#!/usr/bin/env python3
"""Local, transactional task/habit store. CLI accepts arguments, never shell code."""
import datetime as dt
import json
import os
from pathlib import Path
import sqlite3
import sys

ROOT = Path(os.environ.get("RESEARCH_DASHBOARD_DATA", str(Path.home() / "Library/Application Support/Research Dashboard")))
COLORS = ["#e9a044", "#82b8ef", "#e2cd67", "#92c36e", "#c4a1e5", "#ef9c9a"]
SCHEMA = """
CREATE TABLE IF NOT EXISTS tasks(
 id INTEGER PRIMARY KEY, title TEXT NOT NULL, created_day TEXT NOT NULL,
 completed_day TEXT, archived INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS habits(
 id INTEGER PRIMARY KEY, title TEXT NOT NULL, color TEXT NOT NULL,
 archived INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS habit_logs(
 habit_id INTEGER NOT NULL REFERENCES habits(id), day TEXT NOT NULL,
 PRIMARY KEY(habit_id, day));
"""
def today():
    return dt.date.today()
def title(s):
    s = s.strip()
    if not s or len(s)>200 or any(ord(c)<32 for c in s):
        raise ValueError("Enter 1–200 characters on one line.")
    return s
def ident(s):
    n = int(s)
    if n < 1: raise ValueError("Invalid ID.")
    return n
def day(s):
    d = dt.date.fromisoformat(s)
    if d.isoformat()!=s or d>today(): raise ValueError("Choose today or an earlier date.")
    return s
def connect():
    ROOT.mkdir(mode=0o700, parents=True, exist_ok=True)
    db = sqlite3.connect(str(ROOT/"dashboard.sqlite3"), timeout=8)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    db.executescript(SCHEMA)
    return db
def require_row(db, table, n):
    # table is an internal constant, never a CLI argument
    if not db.execute("SELECT 1 FROM "+table+" WHERE id=? AND archived=0",(n,)).fetchone():
        raise ValueError("Item no longer exists.")
def resolve(db,table,query):
    q=query.strip()
    if q.startswith("#") and q[1:].isdigit():
        rows=db.execute("SELECT id,title FROM "+table+" WHERE id=? AND archived=0",(int(q[1:]),)).fetchall()
    else:
        rows=[r for r in db.execute("SELECT id,title FROM "+table+" WHERE archived=0") if r["title"].casefold()==q.casefold()]
    if len(rows)!=1:
        raise ValueError("Use an exact title or #ID; no unique active item matched.")
    return rows[0]["id"]
def snapshot(db, offset):
    if not -520 <= offset <= 0: raise ValueError("Week out of range.")
    t=today()
    monday=t-dt.timedelta(days=t.weekday())+dt.timedelta(weeks=offset)
    days=[(monday+dt.timedelta(days=i)).isoformat() for i in range(7)]
    tasks=[dict(x) for x in db.execute("SELECT id,title,created_day,completed_day FROM tasks WHERE archived=0 AND (completed_day IS NULL OR completed_day=?) ORDER BY id",(t.isoformat(),))]
    habits=[dict(x) for x in db.execute("SELECT id,title,color FROM habits WHERE archived=0 ORDER BY id")]
    for h in habits:
        h["days"]=[x[0] for x in db.execute("SELECT day FROM habit_logs WHERE habit_id=? AND day BETWEEN ? AND ? ORDER BY day",(h["id"],days[0],days[-1]))]
    return {"today":t.isoformat(),"week":offset,"days":days,"tasks":tasks,"habits":habits}
def dispatch(db, cmd, args):
    if cmd=="snapshot" and len(args)==1: return snapshot(db,int(args[0]))
    if cmd=="list-tasks" and not args:
        tasks=snapshot(db,0)["tasks"]
        return "\n".join(("✓" if t["completed_day"] else "○")+" #"+str(t["id"])+"  "+t["title"] for t in tasks) or "No tasks yet."
    if cmd=="list-habits" and not args:
        state=snapshot(db,0)
        return "\n".join(("✓" if state["today"] in h["days"] else "○")+" #"+str(h["id"])+"  "+h["title"] for h in state["habits"]) or "No habits yet."
    if cmd=="complete-task" and len(args)==1:
        n=resolve(db,"tasks",args[0])
        current=db.execute("SELECT completed_day FROM tasks WHERE id=?",(n,)).fetchone()[0]
        if current and current!=today().isoformat(): raise ValueError("Task was completed on an earlier day.")
        db.execute("UPDATE tasks SET completed_day=? WHERE id=?",(today().isoformat(),n))
    elif cmd=="log-habit" and len(args)==1:
        n=resolve(db,"habits",args[0])
        db.execute("INSERT OR IGNORE INTO habit_logs(habit_id,day) VALUES (?,?)",(n,today().isoformat()))
    elif cmd=="add-task" and len(args)==1:
        db.execute("INSERT INTO tasks(title,created_day) VALUES (?,?)",(title(args[0]), today().isoformat()))
    elif cmd=="edit-task" and len(args)==2:
        n=ident(args[0]); require_row(db,"tasks",n)
        db.execute("UPDATE tasks SET title=? WHERE id=?",(title(args[1]),n))
    elif cmd=="set-task" and len(args)==2:
        n=ident(args[0]); require_row(db,"tasks",n)
        if args[1] not in ("0","1"): raise ValueError("Invalid completion.")
        db.execute("UPDATE tasks SET completed_day=? WHERE id=?",(today().isoformat() if args[1]=="1" else None,n))
    elif cmd=="archive-task" and len(args)==1:
        n=ident(args[0]);require_row(db,"tasks",n)
        db.execute("UPDATE tasks SET archived=1 WHERE id=?",(n,))
    elif cmd=="add-habit" and len(args)==1:
        n=db.execute("SELECT COUNT(*) FROM habits").fetchone()[0]
        db.execute("INSERT INTO habits(title,color) VALUES (?,?)",(title(args[0]),COLORS[n%len(COLORS)]))
    elif cmd=="edit-habit" and len(args)==2:
        n=ident(args[0]);require_row(db,"habits",n)
        db.execute("UPDATE habits SET title=? WHERE id=?",(title(args[1]),n))
    elif cmd=="archive-habit" and len(args)==1:
        n=ident(args[0]);require_row(db,"habits",n)
        db.execute("UPDATE habits SET archived=1 WHERE id=?",(n,))
    elif cmd=="set-habit" and len(args)==3:
        n=ident(args[0]); d=day(args[1]);require_row(db,"habits",n)
        if args[2]=="1": db.execute("INSERT OR IGNORE INTO habit_logs(habit_id,day) VALUES (?,?)",(n,d))
        elif args[2]=="0": db.execute("DELETE FROM habit_logs WHERE habit_id=? AND day=?",(n,d))
        else: raise ValueError("Invalid completion.")
    else: raise ValueError("Unknown command or incorrect arguments.")
    return {"ok":True}
def main():
    try:
        if len(sys.argv)<2: raise ValueError("Command required.")
        db=connect()
        try:
            with db:
                # Serialize all write transactions, including validation and color assignment.
                db.execute("BEGIN" if sys.argv[1] in ("snapshot","list-tasks","list-habits") else "BEGIN IMMEDIATE")
                result=dispatch(db,sys.argv[1],sys.argv[2:])
        finally: db.close()
        print(result if isinstance(result,str) else json.dumps(result,ensure_ascii=True))
    except (ValueError,sqlite3.Error,OSError) as exc:
        print(json.dumps({"error":str(exc)},ensure_ascii=True),file=sys.stderr)
        return 1
    return 0
if __name__=="__main__": sys.exit(main())

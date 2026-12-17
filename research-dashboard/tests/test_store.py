import concurrent.futures, datetime as dt, json, os, pathlib, sqlite3, subprocess, sys, tempfile, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
class StoreTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.env=dict(os.environ,RESEARCH_DASHBOARD_DATA=self.tmp.name)
    def tearDown(self): self.tmp.cleanup()
    def call(self,*args,ok=True):
        p=subprocess.run([sys.executable,str(ROOT/'store.py'),*map(str,args)],env=self.env,capture_output=True,text=True)
        self.assertEqual(p.returncode,0 if ok else 1,p.stderr)
        return json.loads(p.stdout if ok else p.stderr)
    def state(self,offset=0): return self.call('snapshot',offset)
    def test_tasks(self):
        self.assertEqual(self.state()['tasks'],[])
        self.call('add-task',"日本語 — 'quoted' & $(echo test)")
        t=self.state()['tasks'][0]
        self.assertIn("$(echo test)",t['title'])
        self.call('edit-task',t['id'],'Edited')
        self.call('set-task',t['id'],1)
        self.assertEqual(self.state()['tasks'][0]['completed_day'],dt.date.today().isoformat())
        self.call('set-task',t['id'],0)
        self.assertIsNone(self.state()['tasks'][0]['completed_day'])
        self.call('archive-task',t['id'])
        self.assertEqual(self.state()['tasks'],[])
    def test_rollover(self):
        self.call('add-task','old open');self.call('add-task','old done')
        with sqlite3.connect(pathlib.Path(self.tmp.name)/'dashboard.sqlite3') as db:
            db.execute("UPDATE tasks SET created_day='2020-01-01'")
            db.execute("UPDATE tasks SET completed_day='2020-01-01' WHERE title='old done'")
        self.assertEqual([t['title'] for t in self.state()['tasks']],['old open'])
    def test_habits(self):
        self.call('add-habit','Reading');h=self.state()['habits'][0];n=h['id']
        today=dt.date.today().isoformat();old=(dt.date.today()-dt.timedelta(days=7)).isoformat()
        self.call('set-habit',n,today,1);self.call('set-habit',n,today,1)
        self.call('set-habit',n,old,1)
        self.assertEqual(self.state()['habits'][0]['days'],[today])
        self.assertEqual(self.state(-1)['habits'][0]['days'],[old])
        self.call('set-habit',n,today,0);self.assertEqual(self.state()['habits'][0]['days'],[])
        self.call('edit-habit',n,'Paper reading')
        self.call('archive-habit',n);self.assertEqual(self.state()['habits'],[])
        with sqlite3.connect(pathlib.Path(self.tmp.name)/'dashboard.sqlite3') as db:
            self.assertEqual(db.execute('SELECT COUNT(*) FROM habit_logs').fetchone()[0],1)
    def test_invalid(self):
        self.call('add-task','  ',ok=False);self.call('add-task','x'*201,ok=False)
        self.call('set-task',999,1,ok=False);self.call('snapshot',1,ok=False)
        self.call('add-habit','Test');n=self.state()['habits'][0]['id']
        self.call('set-habit',n,(dt.date.today()+dt.timedelta(days=1)).isoformat(),1,ok=False)
        self.call('set-habit',n,'bad',1,ok=False)
    def test_concurrent(self):
        self.state()
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            list(pool.map(lambda i:self.call('add-task',f'Task {i}'),range(24)))
        self.assertEqual(len(self.state()['tasks']),24)
    def test_raycast_commands(self):
        self.call('add-task','Draft');self.call('add-habit','Reading')
        self.call('complete-task','draft');self.assertTrue(self.state()['tasks'][0]['completed_day'])
        h=self.state()['habits'][0];self.call('log-habit','#'+str(h['id']))
        self.assertEqual(self.state()['habits'][0]['days'],[dt.date.today().isoformat()])
        self.call('add-task','Draft');self.call('complete-task','Draft',ok=False)
    def test_week(self):
        s=self.state();self.assertEqual(len(s['days']),7)
        self.assertEqual(dt.date.fromisoformat(s['days'][0]).weekday(),0)
        self.assertIn(s['today'],s['days'])
if __name__=='__main__': unittest.main(verbosity=2)

/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `dashboard` command */
  export type Dashboard = ExtensionPreferences & {}
  /** Preferences accessible in the `today` command */
  export type Today = ExtensionPreferences & {}
  /** Preferences accessible in the `habits` command */
  export type Habits = ExtensionPreferences & {}
  /** Preferences accessible in the `quick-add-task` command */
  export type QuickAddTask = ExtensionPreferences & {}
  /** Preferences accessible in the `quick-add-habit` command */
  export type QuickAddHabit = ExtensionPreferences & {}
  /** Preferences accessible in the `widget-controls` command */
  export type WidgetControls = ExtensionPreferences & {}
  /** Preferences accessible in the `menu-bar` command */
  export type MenuBar = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `dashboard` command */
  export type Dashboard = {}
  /** Arguments passed to the `today` command */
  export type Today = {}
  /** Arguments passed to the `habits` command */
  export type Habits = {}
  /** Arguments passed to the `quick-add-task` command */
  export type QuickAddTask = {
  /** Task title */
  "title": string
}
  /** Arguments passed to the `quick-add-habit` command */
  export type QuickAddHabit = {
  /** Habit name */
  "title": string
}
  /** Arguments passed to the `widget-controls` command */
  export type WidgetControls = {}
  /** Arguments passed to the `menu-bar` command */
  export type MenuBar = {}
}


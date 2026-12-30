# Classes can be saved as a file

Everything a Class earns lives in one browser's `localStorage`. Clearing the
browser's data, or getting a new computer, loses a year of animals. Accounts
and a server would solve that, but they would also mean holding schools' data,
which the project avoids on purpose.

So the teacher can save a Backup: one JSON file with every Class, its
Creatures, Collection and Notes. It is made and read in the browser, and never
sent anywhere.

## Loading only adds

A file may be weeks old, so it never overwrites. A Class this browser does not
have is added. One that is here exactly as it was saved is skipped. One that
has changed since is added beside it as a copy, and the teacher deletes
whichever they do not want. Merging the two would need rules nobody could
predict from the screen.

## What stays out

Settings, because the microphone and its calibration belong to the room and
the device, and the Timer, because it belongs to one moment of one lesson.

## Consequences

- The file is outside the app's control and may have been edited, so all of it
  is checked before anything is stored. If the browser runs out of room, what
  was written is taken back.
- It has a version number. A change to what a Class keeps must still be able to
  read version 1.
- It holds class names and notes in plain text, and the panel says so.

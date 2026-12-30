# The Timer and Notes float too, just to be read

ADR 0008 left the Timer and Notes in the tab when the Scene floats, because
they would cover a small window and dragging and resizing them inside it is
fiddly. But the class is still working to that Timer and those instructions,
and lost sight of both the moment the teacher opened their slides.

So both go along, as something to read rather than to handle. Notes keep their
place and proportions, and their words shrink with the window; one with nothing
on it stays behind. A Timer that has been started shows in the place and style
the teacher chose, but capped so the Scene stays in view, however
large it is in the tab. Neither takes the pointer.

## Considered options

- **Bring them along with their controls.** Rejected for the reason in ADR 0008. The one exception is clearing the Timer away once the time is up, or
  the message would sit over the Scene until the teacher came back to the tab.
- **Show the Timer before it is started.** Rejected: that is its set-up form,
  which has nothing for the class to read.
- **A setting to choose what floats.** Rejected: putting the Timer away or
  deleting a Note already says so.

## Consequences

A hidden tab reports no element sizes and draws no animation frames, so
whatever is shown in the floating window has to ask that window for them:
`lib/ui/ownSize.ts` for sizes, as `lib/frames.ts` already does for frames.

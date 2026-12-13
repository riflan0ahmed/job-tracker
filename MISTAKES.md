# Mistakes

## Destructured props passed linting

- **What happened:** `const { name } = props` in a component body only
  triggered a `solid/reactivity` warning, so linting still passed.
  Destructuring in the parameter list, such as `function C({ name })`, was
  already an error from `solid/no-destructure`.
- **Fix:** Made `solid/reactivity` an error in `oxlint.config.ts`. The tested
  case, destructuring in the component body, now fails linting. This doesn't
  prove that every form of destructuring is caught.
- **Lesson:** Check that linting fails on a deliberate mistake, not just that
  it reports one. Test the rule again after updating oxlint or the Solid plugin.

## Unsafe cleanup command in a temporary lint check

- **What happened:** Claude wrote a temporary check script that used
  `rm -f $T/*` to clear a scratch folder. If `$T` were empty, this would become
  `rm -f /*` and target files in the system's root folder.
- **Caught by:** Claude Code's safety check blocked the command before any of
  the script ran. Nothing was deleted.
- **Fix:** Rewrote the script to use a new scratch folder for each case, so it
  didn't need to delete anything.
- **Lesson:** Avoid deleting files when a new folder will do. If deletion is
  needed, use a specific path or `"${T:?}"/*`, which stops with an error if `T`
  is unset or empty. It doesn't check that `T` points to the right folder.

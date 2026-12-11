// INTERMEDIATE stage (deliberately UNSAFE, for the shared-history demonstration only).
// ONE global array for every user: anyone's messages leak into everyone else's context.
export const sharedHistory = [];
export function resetSharedHistory() { sharedHistory.length = 0; }

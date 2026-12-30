// Lets a page ask before the person walks away from unsaved changes. Signing
// out checks this first, while the changes can still be saved.
let ask: (() => Promise<boolean>) | null = null;

export const setLeaveCheck = (check: (() => Promise<boolean>) | null) => {
  ask = check;
};
export const hasLeaveCheck = () => !!ask;
export const canLeave = (): Promise<boolean> => (ask ? ask() : Promise.resolve(true));

/** Time is a dependency: injecting it makes "no past events" and "cancel before start" testable. */
export interface Clock {
  now(): Date;
}

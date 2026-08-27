export function householdPaths(householdId: string, dogId: string) {
  const household = `households/${householdId}`;
  const dog = `${household}/dogs/${dogId}`;

  return {
    household,
    members: `${household}/members`,
    dogs: `${household}/dogs`,
    dog,
    events: `${dog}/events`,
    reminders: `${dog}/reminders`,
  };
}

export const Category = {
  CONCERT: 'CONCERT',
  CONFERENCE: 'CONFERENCE',
  SPORTS: 'SPORTS',
  THEATRE: 'THEATRE',
} as const;

export type Category = (typeof Category)[keyof typeof Category];

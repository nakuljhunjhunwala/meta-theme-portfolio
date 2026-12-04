/** The sections of the Glass page, in order. Each id is also the section's anchor. */
export const SECTIONS = [
  { id: "about", label: "About" },
  { id: "experience", label: "Work" },
  { id: "skills", label: "Skills" },
  { id: "projects", label: "Projects" },
  { id: "travel", label: "Travel" },
  { id: "contact", label: "Contact" },
] as const

export type SectionId = (typeof SECTIONS)[number]["id"]

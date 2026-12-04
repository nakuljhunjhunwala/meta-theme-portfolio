/**
 * How each project's cartridge label looks. This is presentation only: the
 * project facts come from constants/portfolio.ts (see data.ts).
 *
 * Art is a 16x16 grid: "a" is cream, "b" is the cartridge colour, "c" is grey.
 */
export interface CartridgeLook {
  /** Short code printed on the label. When null, data.ts derives one from the title. */
  code: string | null
  /** Label colour. Null uses the theme accent. */
  hue: string | null
  art: readonly string[]
}

export const FALLBACK_CARTRIDGE_LOOK: CartridgeLook = {
  code: null,
  hue: null,
  art: ["................", ".aaaaaaaaaaaaaa.", ".a............a.", ".a.bbbbbbbbbb.a.", ".a............a.", ".a.cccccccc...a.", ".a............a.", ".a.cccccc.....a.", ".a............a.", ".a.cccccccc...a.", ".a............a.", ".a.bbbb.......a.", ".a............a.", ".aaaaaaaaaaaaaa.", "................", "................"],
}

export const CARTRIDGE_LOOKS: Readonly<Record<string, CartridgeLook>> = {
  "storytime-calendar": {
    code: "STC",
    hue: "#F2B632",
    art: ["................", ".aaaaaaaaaaaaaa.", ".abbbbbbbbbbbba.", ".abbbbbbbbbbbba.", ".aaaaaaaaaaaaaa.", ".a............a.", ".a.....cc.....a.", ".a.....cc.....a.", ".a..cccccccc..a.", ".a...cccccc...a.", ".a...ccc.cc...a.", ".a..cc....cc..a.", ".a............a.", ".aaaaaaaaaaaaaa.", "................", "................"],
  },
  "credit-card-recommendation-system": {
    code: "CCR",
    hue: "#2FB7A3",
    art: ["................", "................", ".aaaaaaaaaaaaaa.", ".a............a.", ".abbbbbbbbbbbba.", ".abbbbbbbbbbbba.", ".a............a.", ".a.....cc..c..a.", ".a.aaa.cc.c...a.", ".a.......c....a.", ".a.aa...c.cc..a.", ".a.....c..cc..a.", ".a............a.", ".aaaaaaaaaaaaaa.", "................", "................"],
  },
  "meta-portfolio-website": {
    code: "META",
    hue: null,
    art: ["aaaaaaaaaaaaaaaa", "a..............a", "a.bbbbbbbbbbbb.a", "a.b..........b.a", "a.b.cccccccc.b.a", "a.b.c......c.b.a", "a.b.c.aaaa.c.b.a", "a.b.c.a..a.c.b.a", "a.b.c.a..a.c.b.a", "a.b.c.aaaa.c.b.a", "a.b.c......c.b.a", "a.b.cccccccc.b.a", "a.b..........b.a", "a.bbbbbbbbbbbb.a", "a..............a", "aaaaaaaaaaaaaaaa"],
  },
  "b2b-api-system": {
    code: "B2B",
    hue: "#7CC4FF",
    art: ["................", ".aaaaaa.........", ".abbbba.........", ".abbbbaccccc....", ".abbbba....c....", ".aaaaaa....c....", "...........c....", "...........c....", "...........c....", ".........aaaaaa.", ".........abbbba.", ".........abbbba.", ".........abbbba.", ".........aaaaaa.", "................", "................"],
  },
  "nlp-chatbot": {
    code: "NLP",
    hue: "#FF4D8D",
    art: ["................", "..aaaaaaaaaaaa..", ".a............a.", ".a....b.......a.", ".a..b.b..b....a.", ".a..b.b.bb.b..a.", ".a.bb.bbbb.bb.a.", ".a..b.b.bb.b..a.", ".a..b.b..b....a.", ".a....b.......a.", "..aaaaaaaaaaaa..", "....aa..........", "...aa...........", "..aa............", "................", "................"],
  },
  digicard: {
    code: "DIGI",
    hue: "#B59CFF",
    art: ["................", ".aaaaaaaaaaaaaa.", ".a............a.", ".a.bbb..ccccc.a.", ".a.bbb........a.", ".a.bbb..cccc..a.", ".a............a.", ".a.cccc..aaaa.a.", ".a.......a.aa.a.", ".a.ccc...aa.a.a.", ".a.......aaaa.a.", ".a............a.", ".aaaaaaaaaaaaaa.", "................", "................", "................"],
  },
}

import { memo } from "react"
import { PIP_COUNT, SKILL_GROUPS } from "./data"

const PIPS = Array.from({ length: PIP_COUNT }, (_, index) => index)

function SkillsSection() {
  return (
    <div className="arc-grid arc-g3">
      {SKILL_GROUPS.map((group) => (
        <div className="arc-card" key={group.label}>
          <span className="arc-label">
            {group.label} &middot; {group.skills.length}
          </span>
          {group.skills.map((skill) => (
            <div className="arc-skill" key={skill.name}>
              <span>{skill.name}</span>
              <span className="arc-skill-pips" role="img" aria-label={`${skill.years} years`}>
                {PIPS.map((pip) => (
                  <i key={pip} data-on={pip < skill.pips} />
                ))}
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

export default memo(SkillsSection)

"use client"

import { useEffect, useRef } from "react"
import { motion } from "framer-motion"
import { ExternalLink, FileText, Github, IdCard, Linkedin, Mail, MessageCircle, Plane, type LucideIcon } from "lucide-react"
import TravelEmbed from "../portfolio/TravelEmbed"
import { personalInfo } from "@/constants/portfolio"
import ThemeSwitcher from "../portfolio/ThemeSwitcher"
import ChatBubble from "../portfolio/ChatBubble"
import ThemeDock from "./ThemeDock"
import "./landing.css"

const PROFILE_LINKS: Record<string, { label: string; Icon: LucideIcon }> = {
    LinkedIn: { label: "LinkedIn", Icon: Linkedin },
    GitHub: { label: "GitHub", Icon: Github },
    WhatsApp: { label: "WhatsApp", Icon: MessageCircle },
    DigiCard: { label: "Digital card", Icon: IdCard },
}

const ROLE_PARTS = personalInfo.title.split("|").map((part) => part.trim())

const ARC_YELLOW =
    "M21.156.601c4.38 3.675 6.465 9.406 5.473 15.035-.993 5.629-4.913 10.301-10.285 12.257-5.371 1.955-11.378.896-15.757-2.779l2.057-2.451c3.503 2.939 8.309 3.787 12.606 2.223 4.297-1.564 7.434-5.302 8.228-9.805.794-4.503-.875-9.089-4.378-12.028L21.156.601z"
const ARC_TEAL =
    "M.144 8.928C3.002 3.977 8.284.928 14 .928c5.716 0 10.998 3.05 13.856 8 2.858 4.95 2.858 11.049 0 16l-2.771-1.6c2.287-3.96 2.286-8.84 0-12.8-2.286-3.96-6.512-6.4-11.085-6.4-4.573 0-8.799 2.44-11.085 6.4L.144 8.928z"

/** Three faint shapes that drift behind the hero. */
const HeroShapes = () => (
    <>
        <svg className="lp-shape lp-shape-wide" style={{ top: "11%", left: "17%", rotate: "40deg" }} width="30" height="32" viewBox="0 0 27 29" aria-hidden="true">
            <path fill="#FFD15C" d={ARC_YELLOW} />
        </svg>
        <svg className="lp-shape lp-shape-wide" style={{ top: "50%", left: "19%", rotate: "60deg" }} width="26" height="22" viewBox="0 0 30 25" aria-hidden="true">
            <path fill="#44D7B6" d={ARC_TEAL} />
        </svg>
        <svg className="lp-shape" style={{ top: "30%", right: "9%", rotate: "120deg" }} width="26" height="28" viewBox="0 0 27 29" aria-hidden="true">
            <path fill="#FFD15C" d={ARC_YELLOW} />
        </svg>
    </>
)

const LandingPage = () => {
    const heroRef = useRef<HTMLElement>(null)

    // Stop the shape animations once the hero is off screen.
    useEffect(() => {
        const hero = heroRef.current
        if (!hero) return
        const observer = new IntersectionObserver(([entry]) => {
            hero.classList.toggle("is-off", !entry.isIntersecting)
        })
        observer.observe(hero)
        return () => observer.disconnect()
    }, [])

    return (
        <div className="landing-root min-h-screen relative">
            <ThemeSwitcher />
            <ChatBubble />

            <main className="relative z-10">
                <section ref={heroRef} className="lp-hero">
                    <HeroShapes />

                    <div className="lp-id">
                        <img className="lp-photo" src={personalInfo.avatar} alt={personalInfo.name} width={132} height={132} />
                        <h1 className="lp-name">{personalInfo.name}</h1>
                        <p className="lp-role">
                            {ROLE_PARTS.map((part) => (
                                <span key={part}>{part}</span>
                            ))}
                        </p>
                    </div>

                    <div className="lp-quick">
                        <a className="lp-pill" href={personalInfo.resumeUrl} download="Nakul_Jhunjhunwala_Resume.pdf">
                            <FileText size={17} aria-hidden="true" />
                            Resume
                        </a>
                        <a className="lp-pill" href={`mailto:${personalInfo.email}`}>
                            <Mail size={17} aria-hidden="true" />
                            Contact
                        </a>
                        <span className="lp-rule" aria-hidden="true" />
                        <nav className="lp-icons" aria-label="Profiles">
                            {personalInfo.socialLinks.map((social) => {
                                const link = PROFILE_LINKS[social.platform]
                                if (!link) return null
                                return (
                                    <a
                                        key={social.platform}
                                        href={social.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={link.label}
                                        data-tip={link.label}
                                    >
                                        <link.Icon size={19} aria-hidden="true" />
                                    </a>
                                )
                            })}
                        </nav>
                    </div>

                    <ThemeDock />
                </section>

                {/* Beyond Code — Travel Teaser */}
                <section className="container mx-auto px-4 py-20">
                    <motion.div
                        className="max-w-4xl mx-auto"
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        viewport={{ once: true }}
                    >
                        <div className="text-center mb-8">
                            <h2 className="text-3xl md:text-4xl font-bold mb-3 flex items-center justify-center gap-3">
                                <Plane className="w-8 h-8 text-amber-400" />
                                When I&apos;m Not Coding
                            </h2>
                            <p className="text-gray-400 text-lg">
                                Honest itineraries. Real costs. No influencer BS.
                            </p>
                        </div>

                        {/* Compact map embed */}
                        <div className="rounded-2xl overflow-hidden border border-gray-700/50 bg-gray-800/30 backdrop-blur-sm">
                            <TravelEmbed
                                view="map"
                                height="420px"
                                showExploreButton={false}
                            />
                        </div>

                        {/* CTA */}
                        <div className="flex justify-center mt-6">
                            <a
                                href="https://travel.nakuljhunjhunwala.in"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-full font-semibold hover:from-amber-600 hover:to-orange-600 transition-all duration-300 transform hover:scale-105"
                            >
                                <Plane className="w-5 h-5" />
                                Explore My Travel Journal
                                <ExternalLink className="w-4 h-4" />
                            </a>
                        </div>
                    </motion.div>
                </section>
            </main>
        </div>
    )
}

export default LandingPage

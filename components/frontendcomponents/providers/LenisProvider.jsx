"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import Lenis from "lenis"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

const LenisProvider = ({ children }) => {
    const pathname = usePathname()
    const lenisRef = useRef(null)
    const isScrollbarDragging = useRef(false)

    useEffect(() => {
        const lenis = new Lenis({
            duration: 3,
            smoothWheel: true,
            syncTouch: false,
            anchors: true,

            prevent: (node) => {
                let element = node

                while (element && element !== document.body) {
                    const style = window.getComputedStyle(element)

                    const isScrollable =
                        (style.overflowY === "auto" ||
                            style.overflowY === "scroll") &&
                        element.scrollHeight > element.clientHeight

                    if (isScrollable) {
                        return true
                    }

                    element = element.parentElement
                }

                return false
            },
        })

        lenisRef.current = lenis

        lenis.on("scroll", ScrollTrigger.update)

        const update = (time) => {
            // Don't let Lenis fight native (window) scrollbar movement
            if (isScrollbarDragging.current) {
                lenis.scrollTo(window.scrollY, {
                    immediate: true,
                    force: true,
                })
                return
            }
            lenis.raf(time * 1000)
        }
        gsap.ticker.add(update)
        gsap.ticker.lagSmoothing(0)

        // Codewitharmy detecting native browser scrollbar click ok ):-
        const handleMouseDown = (e) => {
            const documentWidth = document.documentElement.clientWidth
            const windowWidth = window.innerWidth
            const scrollbarWidth = windowWidth - documentWidth
            if (
                scrollbarWidth > 0 &&
                e.clientX >= documentWidth
            ) {
                isScrollbarDragging.current = true
                lenis.scrollTo(window.scrollY, {
                    immediate: true,
                    force: true,
                })
            }
        }

        const handleMouseUp = () => {
            if (!isScrollbarDragging.current) {
                return
            }

            isScrollbarDragging.current = false
            lenis.scrollTo(window.scrollY, {
                immediate: true,
                force: true,
            })
            ScrollTrigger.refresh()
        }

        document.addEventListener("mousedown", handleMouseDown)
        document.addEventListener("mouseup", handleMouseUp)

        return () => {
            document.removeEventListener("mousedown", handleMouseDown)
            document.removeEventListener("mouseup", handleMouseUp)
            gsap.ticker.remove(update)
            lenis.destroy()
            lenisRef.current = null
        }
    }, [])

    // Codewitharmy Scroll to top whenever route changes
    useEffect(() => {
        if (!lenisRef.current) return
        lenisRef.current.scrollTo(0, {
            immediate: true,
            force: true,
        })
        window.scrollTo(0, 0)
        requestAnimationFrame(() => {
            ScrollTrigger.refresh()
        })
    }, [pathname])

    return children
}

export default LenisProvider
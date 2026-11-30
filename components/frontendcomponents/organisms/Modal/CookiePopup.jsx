'use client'

import React, { useEffect } from 'react'

const CookiePopup = () => {
    useEffect(() => {
        const popup = document.getElementById('cookie-popup')

        if (!popup) return

        const acceptBtn = popup.querySelector('.accept')
        const declineBtn = popup.querySelector('.decline')

        if (!localStorage.getItem('cookieConsent')) {
            const timer = setTimeout(() => {
                popup.classList.add('show')
            }, 1000)

            const handleAccept = () => {
                localStorage.setItem('cookieConsent', 'true')
                popup.classList.remove('show')
            }

            const handleDecline = () => {
                popup.classList.remove('show')
            }

            acceptBtn?.addEventListener('click', handleAccept)
            declineBtn?.addEventListener('click', handleDecline)

            return () => {
                clearTimeout(timer)
                acceptBtn?.removeEventListener('click', handleAccept)
                declineBtn?.removeEventListener('click', handleDecline)
            }
        }
    }, [])

    return (
        <section>
            <div id="cookie-popup" className="cookie-popup">
                <p>
                    By using this website, you agree to our use of cookies.
                    We use cookies to provide you with a great experience and
                    to help our website run effectively.
                </p>

                <div>
                    <button className="decline">
                        <span>Decline</span>
                    </button>

                    <button className="accept">
                        <span>Accept</span>
                    </button>
                </div>
            </div>
        </section>
    )
}

export default CookiePopup
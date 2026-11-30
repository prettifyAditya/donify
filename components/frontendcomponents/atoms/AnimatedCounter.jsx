"use client";

import React, { useState, useEffect, useRef } from 'react';

const AnimatedCounter = ({ end, duration = 2000 }) => {
    const [count, setCount] = useState(0);
    const countRef = useRef(null);

    useEffect(() => {
        let isAnimated = false;

        const startAnimation = () => {
            if (isAnimated) return;
            isAnimated = true;

            let startTimestamp = null;
            const step = (timestamp) => {
                if (!startTimestamp) startTimestamp = timestamp;
                const progress = Math.min((timestamp - startTimestamp) / duration, 1);
                setCount(Math.floor(progress * end));
                if (progress < 1) {
                    window.requestAnimationFrame(step);
                } else {
                    setCount(end);
                }
            };
            window.requestAnimationFrame(step);
        };

        if (typeof IntersectionObserver === 'undefined') {
            startAnimation();
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    startAnimation();
                    if (countRef.current) {
                        observer.unobserve(countRef.current);
                    }
                }
            },
            { threshold: 0 }
        );

        if (countRef.current) {
            observer.observe(countRef.current);
        }

        const timeoutId = setTimeout(() => {
            if (!isAnimated) {
                startAnimation();
            }
        }, 1500);

        return () => {
            if (countRef.current) observer.unobserve(countRef.current);
            observer.disconnect();
            clearTimeout(timeoutId);
        };
    }, [end, duration]);

    return <div ref={countRef} style={{ display: 'inline-block' }}>{count}</div>;
};

export default AnimatedCounter;

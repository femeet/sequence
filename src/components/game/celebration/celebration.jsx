import './celebration.css';
import {useEffect, useMemo, useRef, useState} from "react";
import {TeamMappings} from "../../../utils/constants";

const TeamColours = [
    ["#e5484d", "#ff8a8d", "#b91c1c"],
    ["#3b82f6", "#93c5fd", "#1d4ed8"],
    ["#22c55e", "#86efac", "#15803d"],
];
const GOLD = ["#ffd24d", "#fff1b8"];
const SHOW_FOR = 5500;

const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Paper confetti from both bottom corners, falling with a little drift and spin
const useConfetti = (canvasRef, colours, amount) => {
    useEffect(() => {
        if (reduceMotion()) return;
        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");
        const scale = window.devicePixelRatio || 1;
        const resize = () => {
            canvas.width = window.innerWidth * scale;
            canvas.height = window.innerHeight * scale;
            context.setTransform(scale, 0, 0, scale, 0, 0);
        };
        resize();
        window.addEventListener("resize", resize);

        const width = window.innerWidth;
        const height = window.innerHeight;
        const pieces = Array.from({length: amount}, (_, i) => {
            const fromLeft = i % 2 === 0;
            const angle = (fromLeft ? -60 : -120) + (Math.random() - 0.5) * 40;
            const speed = 9 + Math.random() * 9;
            return {
                x: fromLeft ? 0 : width,
                y: height * 0.85,
                vx: Math.cos(angle * Math.PI / 180) * speed * (width / 900 + 0.4),
                vy: Math.sin(angle * Math.PI / 180) * speed * 1.4,
                size: 6 + Math.random() * 7,
                spin: Math.random() * Math.PI,
                spinSpeed: (Math.random() - 0.5) * 0.3,
                wobble: Math.random() * 10,
                colour: colours[i % colours.length],
                delay: Math.floor(Math.random() * 18),
            };
        });

        let frame;
        let tick = 0;
        const draw = () => {
            tick++;
            context.clearRect(0, 0, width, height);
            let alive = 0;
            pieces.forEach(p => {
                if (tick < p.delay) { alive++; return; }
                p.vy += 0.28;
                p.vx *= 0.985;
                p.vy *= 0.985;
                p.x += p.vx + Math.sin((tick + p.wobble) / 8) * 0.8;
                p.y += p.vy;
                p.spin += p.spinSpeed;
                if (p.y > height + 20) return;
                alive++;
                context.save();
                context.translate(p.x, p.y);
                context.rotate(p.spin);
                context.scale(1, Math.cos(tick / 6 + p.wobble));
                context.fillStyle = p.colour;
                context.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
                context.restore();
            });
            if (alive > 0) frame = requestAnimationFrame(draw);
        };
        frame = requestAnimationFrame(draw);

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("resize", resize);
        };
    }, [canvasRef, colours, amount]);
}

/**
 * Confetti and a spray-painted banner when the game ends
 * */
const Celebration = ({team, won}) => {
    const canvasRef = useRef();
    const [visible, setVisible] = useState(true);
    const colours = useMemo(() => [...TeamColours[team], ...GOLD], [team]);
    useConfetti(canvasRef, colours, won ? 220 : 90);

    useEffect(() => {
        const timer = setTimeout(() => setVisible(false), SHOW_FOR);
        return () => clearTimeout(timer);
    }, []);

    // Paint splatters around the words, placed once
    const splatters = useMemo(() => Array.from({length: 18}, (_, i) => ({
        left: `${4 + Math.random() * 92}%`,
        top: `${18 + Math.random() * 60}%`,
        size: 3 + Math.random() * 10,
        delay: `${0.2 + i * 0.035}s`,
    })), []);

    const words = won ? "You won!" : `${TeamMappings[team]} wins!`;

    return (
        <div className={`celebration team-${team} ${visible ? "" : "fading"}`}>
            <canvas ref={canvasRef} className="confetti" aria-hidden="true"/>
            {visible &&
                <button type="button" className="graffiti" onClick={() => setVisible(false)}
                        aria-label={`${won ? "You won!" : `Team ${TeamMappings[team]} won.`} Close`}>
                    <span className="splatters" aria-hidden="true">
                        {splatters.map((s, i) => (
                            <i key={i} style={{left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: s.delay}}/>
                        ))}
                    </span>
                    <span className="tag" aria-hidden="true">
                        {[...words].map((letter, i) => (
                            <span key={i} className="letter" style={{"--i": i}}>{letter === " " ? "\u00a0" : letter}</span>
                        ))}
                    </span>
                    <span className="drips" aria-hidden="true"><i/><i/><i/><i/></span>
                    {!won && <span className="sub">Good game!</span>}
                </button>}
        </div>
    );
}

export default Celebration;

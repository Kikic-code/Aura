import { useState, useEffect, useRef } from 'react';

export const ScrollTypewriter = ({ text, speed = 50, className = "" }) => {
  const [displayedText, setDisplayedText] = useState("");
  const [isIntersecting, setIsIntersecting] = useState(false);
  const elementRef = useRef(null);

  useEffect(() => {
    let observer;
    
    const timeout = setTimeout(() => {
      if (!elementRef.current) return;
      
      // Fallback: If it's already clearly in the viewport when this timeout runs, trigger it immediately.
      const rect = elementRef.current.getBoundingClientRect();
      if (rect.top >= 0 && rect.top <= (window.innerHeight || document.documentElement.clientHeight)) {
        setIsIntersecting(true);
        return;
      }

      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsIntersecting(true);
            if (elementRef.current) observer.unobserve(elementRef.current);
          }
        },
        { threshold: 0, rootMargin: '50px' }
      );

      observer.observe(elementRef.current);
    }, 300);

    return () => {
      clearTimeout(timeout);
      if (observer) observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!isIntersecting) return;

    if (displayedText.length < text.length) {
      const timeout = setTimeout(() => {
        setDisplayedText(text.slice(0, displayedText.length + 1));
      }, speed);
      return () => clearTimeout(timeout);
    }
  }, [isIntersecting, displayedText, text, speed]);

  return (
    <>
      <span ref={elementRef} aria-hidden="true" style={{ display: 'inline-block', width: 0 }} />
      {displayedText}
      {displayedText.length < text.length && (
        <span 
          style={{ 
            borderRight: '2px solid #38bdf8', 
            marginLeft: '2px',
            animation: 'pulse 1s infinite',
            WebkitTextFillColor: '#38bdf8' // ensure cursor ignores parent transparent gradients
          }}
        >
          &nbsp;
        </span>
      )}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>
    </>
  );
};

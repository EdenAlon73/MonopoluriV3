import { useState } from 'react';

// Date-range state where clamping happens in the setters (no render-then-correct
// effect): both ends are capped at maxIso, and the range can never invert.
export function useClampedDateRange(initialStart: string, initialEnd: string, maxIso: string) {
    const [start, setStartRaw] = useState(initialStart);
    const [end, setEndRaw] = useState(initialEnd);

    const setStart = (value: string) => {
        const clamped = value && value > maxIso ? maxIso : value;
        setStartRaw(clamped);
        setEndRaw((prev) => (prev && clamped && prev < clamped ? clamped : prev));
    };

    const setEnd = (value: string) => {
        let clamped = value && value > maxIso ? maxIso : value;
        if (clamped && start && clamped < start) clamped = start;
        setEndRaw(clamped);
    };

    return { start, end, setStart, setEnd };
}

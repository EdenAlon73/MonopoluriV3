"use client";

import { motion, useReducedMotion } from "framer-motion";

// App Router remounts a template on every navigation, so this gives each
// page a calm rise-and-fade entrance when switching tabs.
export default function Template({ children }: { children: React.ReactNode }) {
    const reduceMotion = useReducedMotion();

    if (reduceMotion) return <>{children}</>;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
        >
            {children}
        </motion.div>
    );
}

import { createContext, useContext } from 'react';

/**
 * How much room the floating tab bar takes at the foot of the screen (0 outside the tabs). Tab pages add it to their
 * bottom padding, and anything pinned to the bottom sits above it, so the bar never covers content.
 */
export const TabSpace = createContext(0);
export const useTabSpace = () => useContext(TabSpace);

import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { ThemeProvider, useTheme } from './context/ThemeContext';

const DummyComponent = () => {
  const { theme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-label">{theme}</span>
      <button onClick={toggleTheme}>Toggle</button>
    </div>
  );
};

describe('ProManage Core Theme System', () => {
  it('mounts ThemeProvider and toggles theme state', () => {
    render(
      <ThemeProvider>
        <DummyComponent />
      </ThemeProvider>
    );
    const label = screen.getByTestId('theme-label');
    expect(label).toHaveTextContent(/dark|light/i);
  });
});


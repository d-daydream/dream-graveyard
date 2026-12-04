import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import App from './App';
import { saveDreams, _resetPersistedIds } from './storage';
import { seededDreams } from './fixtures';

function renderFull() {
  localStorage.clear();
  _resetPersistedIds();
  saveDreams(seededDreams());
  return render(<App />);
}

const plots = () => screen.getAllByRole('button', { name: /^Open entry:/ });

beforeEach(() => {
  localStorage.clear();
  _resetPersistedIds();
});

describe('keyboard: eight seeded entries', () => {
  it('renders eight focusable plot buttons in slot order', () => {
    renderFull();
    const ps = plots();
    expect(ps).toHaveLength(8);
    ps.forEach((p, i) => {
      expect(p).toHaveAttribute('data-dream-id', `seed-${i}`);
      expect(p).not.toHaveAttribute('tabindex', '-1');
    });
  });

  it('every plot can take focus', () => {
    renderFull();
    for (const p of plots()) {
      p.focus();
      expect(p).toHaveFocus();
    }
  });

  it('activating a plot opens the dialog, focuses Close, and hides the scene', () => {
    const { container } = renderFull();
    fireEvent.click(plots()[3]);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus();
    expect(container.querySelector('.app__scene-wrap')).toHaveAttribute('aria-hidden', 'true');
  });

  it('Escape closes the dialog and returns focus to the plot that opened it', () => {
    renderFull();
    fireEvent.click(plots()[5]);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(plots()[5]).toHaveFocus();
  });

  it('focus trap wraps Tab on the last control and Shift+Tab on the first', () => {
    renderFull();
    fireEvent.click(plots()[0]);
    const dialog = screen.getByRole('dialog');
    const buttons = within(dialog).getAllByRole('button');
    const first = buttons[0];
    const last = buttons[buttons.length - 1];

    act(() => { last.focus(); });
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(first).toHaveFocus();

    act(() => { first.focus(); });
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();
  });

  it('successful Release closes the dialog and moves focus to the recorder', () => {
    renderFull();
    fireEvent.click(plots()[2]);
    fireEvent.click(screen.getByRole('button', { name: /Release/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Let them go' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(plots()).toHaveLength(7);
    expect(document.getElementById('dream-input')).toHaveFocus();
  });
});

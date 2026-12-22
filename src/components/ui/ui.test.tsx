import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Inbox } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { Alert } from './Alert';
import { Badge } from './Badge';
import { Button } from './Button';
import { Dropdown } from './Dropdown';
import { EmptyState } from './EmptyState';
import { Input } from './Input';
import { Modal } from './Modal';
import { SearchInput } from './SearchInput';
import { Tabs } from './Tabs';

describe('Button', () => {
  it('renders variants and blocks interaction while loading or disabled', () => {
    const onClick = vi.fn();
    render(
      <>
        <Button onClick={onClick}>Primary</Button>
        <Button variant="danger">Delete</Button>
        <Button loading onClick={onClick}>
          Saving
        </Button>
        <Button disabled onClick={onClick}>
          Unavailable
        </Button>
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Primary' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    const loading = screen.getByRole('button', { name: /saving/i });
    expect(loading).toBeDisabled();
    expect(loading).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Unavailable' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  });
});

describe('Input and SearchInput', () => {
  it('associates label, helper and error with the field', () => {
    render(<Input label="Email" helperText="We never share it." error="Enter a valid email." />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.getAttribute('aria-describedby')).toContain('helper');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email.');
  });

  it('clears search with the clear button and with Escape', () => {
    function Harness() {
      const [value, setValue] = useState('vitamin');
      return <SearchInput label="Search" value={value} onValueChange={setValue} />;
    }
    render(<Harness />);
    const input = screen.getByLabelText('Search');
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(input).toHaveValue('');
    fireEvent.change(input, { target: { value: 'cream' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveValue('');
  });
});

describe('Tabs', () => {
  it('supports arrow-key navigation', () => {
    render(
      <Tabs
        ariaLabel="Example"
        items={[
          { id: 'a', label: 'Alpha', content: <p>Alpha panel</p> },
          { id: 'b', label: 'Beta', content: <p>Beta panel</p> },
        ]}
      />,
    );
    const alpha = screen.getByRole('tab', { name: 'Alpha' });
    expect(alpha).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(alpha, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Beta panel');
  });
});

describe('Dropdown', () => {
  it('opens, selects with the keyboard and closes on Escape', () => {
    const onValueChange = vi.fn();
    render(
      <Dropdown
        label="Language"
        onValueChange={onValueChange}
        options={[
          { value: 'en', label: 'English' },
          { value: 'fr', label: 'Français' },
        ]}
      />,
    );
    const button = screen.getByRole('button', { name: /language/i });
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(onValueChange).toHaveBeenCalledWith('fr');

    fireEvent.click(button);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(button, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});

describe('Modal, Alert, Badge, EmptyState', () => {
  it('closes the modal on Escape', () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="About">
        <p>Content</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'About' })).toHaveAttribute('aria-modal', 'true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('renders status variants with appropriate roles', () => {
    render(
      <>
        <Alert variant="success" title="Done">
          Recognised.
        </Alert>
        <Alert variant="error" title="Problem">
          Camera unavailable.
        </Alert>
        <Badge variant="warning">Check packaging</Badge>
        <EmptyState icon={Inbox} title="No scans yet" description="Scans will appear here." />
      </>,
    );
    expect(
      screen.getAllByRole('status').some((el) => el.textContent?.includes('Recognised.')),
    ).toBe(true);
    expect(screen.getByRole('alert')).toHaveTextContent('Camera unavailable.');
    expect(screen.getByText('Check packaging')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No scans yet' })).toBeInTheDocument();
  });
});

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ApplicationForm from '../components/ApplicationForm.jsx';

describe('ApplicationForm', () => {
  it('shows validation errors and does not submit when required fields are empty', async () => {
    const onSubmit = vi.fn();
    render(<ApplicationForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Company is required')).toBeInTheDocument();
    expect(screen.getByText('Role is required')).toBeInTheDocument();
    expect(screen.getByLabelText(/Company/)).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed values', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<ApplicationForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText(/Company/), '  Frigga Cloud  ');
    await userEvent.type(screen.getByLabelText(/Role/), 'SDE Intern');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'oa');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ company: 'Frigga Cloud', role: 'SDE Intern', status: 'oa', jobType: 'internship' })
    );
  });

  it('shows server-side field errors next to the right field', async () => {
    const onSubmit = vi.fn().mockRejectedValue({
      message: 'Validation failed',
      details: [{ field: 'jobUrl', message: 'Job link must be an http(s) URL' }],
    });
    render(<ApplicationForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText(/Company/), 'X');
    await userEvent.type(screen.getByLabelText(/Role/), 'Y');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Validation failed');
    expect(screen.getByText('Job link must be an http(s) URL')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('pre-fills values when editing, including dates', () => {
    render(
      <ApplicationForm
        onSubmit={vi.fn()}
        initial={{ company: 'Acme', role: 'Intern', status: 'interview', deadline: new Date(2026, 11, 24).toISOString() }}
      />
    );
    expect(screen.getByLabelText(/Company/)).toHaveValue('Acme');
    expect(screen.getByLabelText('Status')).toHaveValue('interview');
    expect(screen.getByLabelText('Next deadline')).toHaveValue('2026-12-24');
  });
});

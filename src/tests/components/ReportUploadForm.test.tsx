import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReportUploadForm } from '../../components/ReportUploadForm';

describe('ReportUploadForm', () => {
  it('submits valid telemetry report', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ReportUploadForm onSubmitReport={onSubmit} isSubmitting={false} />);

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Ingest & Run Pipeline/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('displays validation error for invalid ward number or short observation', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ReportUploadForm onSubmitReport={onSubmit} isSubmitting={false} />);

    const user = userEvent.setup();
    const wardInput = screen.getByLabelText(/Ward Number/i);
    await user.clear(wardInput);
    await user.type(wardInput, '999');
    await user.click(screen.getByRole('button', { name: /Ingest & Run Pipeline/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/Ward number must be an integer/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects unsupported file formats on upload', () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ReportUploadForm onSubmitReport={onSubmit} isSubmitting={false} />);

    const fileInput = screen.getByLabelText(/Optional Satellite \/ UAV Image/i);
    const badFile = new File(['<svg></svg>'], 'payload.svg', { type: 'image/svg+xml' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(screen.getByRole('alert')).toHaveTextContent(/Unsupported file format/i);
  });
});

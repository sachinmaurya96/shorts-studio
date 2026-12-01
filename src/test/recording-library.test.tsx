import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecordingLibrary } from '@/features/shorts/components/RecordingLibrary';

vi.mock('@/hooks/useMediaUrl', () => ({ useMediaUrl: () => ({ url: 'blob:test-video', error: false }) }));
afterEach(cleanup);
const recordings = [{ id: 'take', url: 'media:take', name: 'take.webm', createdAt: '2026-12-01T00:00:00Z', seconds: 5, size: 100 }];

describe('recording delete controls', () => {
  it('lets the user cancel before deleting a recording', () => {
    const onDelete = vi.fn(async () => true);
    render(<RecordingLibrary recordings={recordings} onDelete={onDelete} locked={false} deletingRecording={null} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete recording' }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Delete this recording?');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('deletes the selected take after confirmation', async () => {
    const onDelete = vi.fn(async () => true);
    render(<RecordingLibrary recordings={recordings} onDelete={onDelete} locked={false} deletingRecording={null} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete recording' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete video' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(onDelete).toHaveBeenCalledExactlyOnceWith('take');
  });

  it('keeps confirmation available for a retry when deletion fails', async () => {
    const onDelete = vi.fn(async () => false);
    render(<RecordingLibrary recordings={recordings} onDelete={onDelete} locked={false} deletingRecording={null} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete recording' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete video' }));
    await waitFor(() => expect(onDelete).toHaveBeenCalled());
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('disables deletion while the studio is locked', () => {
    render(<RecordingLibrary recordings={recordings} onDelete={vi.fn()} locked deletingRecording={null} />);
    expect(screen.getByRole('button', { name: 'Delete recording' })).toBeDisabled();
  });
});

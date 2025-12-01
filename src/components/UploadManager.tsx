'use client';

import { useState, useEffect, useCallback } from 'react';

interface Upload {
    id: string;
    file: File;
    progress: number;
    status: 'pending' | 'uploading' | 'completed' | 'error' | 'cancelled';
    sessionUri?: string;
    abortController?: AbortController;
}

export default function UploadManager({
    userId,
    parentId,
    onUploadComplete
}: {
    userId: string;
    parentId: string;
    onUploadComplete: () => void;
}) {
    const [uploads, setUploads] = useState<Upload[]>([]);
    const [isExpanded, setIsExpanded] = useState(false);

    const addUpload = (file: File) => {
        const id = Math.random().toString(36).substring(7);
        const abortController = new AbortController();
        setUploads(prev => [...prev, { id, file, progress: 0, status: 'pending', abortController }]);
        setIsExpanded(true);
        startUpload(id, file, abortController);
    };

    const handleFiles = (files: FileList) => {
        Array.from(files).forEach(addUpload);
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            handleFiles(e.target.files);
            e.target.value = ''; // Reset
        }
    };

    const cancelUpload = (id: string) => {
        setUploads(prev => prev.map(u => {
            if (u.id === id) {
                u.abortController?.abort();
                return { ...u, status: 'cancelled' };
            }
            return u;
        }));
    };

    useEffect(() => {
        const handleFileDrop = (e: any) => {
            const files = e.detail;
            if (files && files.length > 0) {
                handleFiles(files);
            }
        };
        window.addEventListener('file-drop', handleFileDrop);
        return () => window.removeEventListener('file-drop', handleFileDrop);
    }, [parentId]);

    const startUpload = async (id: string, file: File, abortController: AbortController) => {
        try {
            setUploads(prev => prev.map(u => u.id === id ? { ...u, status: 'uploading' } : u));

            // 1. Initiate Upload
            const initRes = await fetch('http://localhost:4000/files/upload/init', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': userId,
                },
                body: JSON.stringify({
                    name: file.name,
                    mimeType: file.type || 'application/octet-stream',
                    parentId: parentId === 'root' ? undefined : parentId,
                }),
                signal: abortController.signal
            });

            if (!initRes.ok) throw new Error('Failed to initiate upload');
            const { sessionUri } = await initRes.json();

            // 2. Upload Chunks
            const chunkSize = 256 * 1024 * 10; // 2.5MB (must be multiple of 256KB)
            let offset = 0;

            while (offset < file.size) {
                if (abortController.signal.aborted) throw new Error('Cancelled');

                const chunk = file.slice(offset, offset + chunkSize);
                const isLast = offset + chunk.size === file.size;

                const res = await fetch(`http://localhost:4000/files/upload/chunk?sessionUri=${encodeURIComponent(sessionUri)}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Range': `bytes ${offset}-${offset + chunk.size - 1}/${file.size}`,
                        'Content-Length': chunk.size.toString(),
                    },
                    body: chunk,
                    signal: abortController.signal
                });

                if (res.status === 308) {
                    // Incomplete, continue
                    const range = res.headers.get('Range'); // "bytes=0-123"
                    if (range) {
                        const match = range.match(/bytes=0-(\d+)/);
                        if (match) {
                            offset = parseInt(match[1], 10) + 1;
                        }
                    }
                } else if (res.ok) {
                    // Complete
                    offset = file.size;
                } else {
                    throw new Error('Upload failed');
                }

                const progress = Math.min(100, Math.round((offset / file.size) * 100));
                setUploads(prev => prev.map(u => u.id === id ? { ...u, progress } : u));
            }

            setUploads(prev => prev.map(u => u.id === id ? { ...u, status: 'completed', progress: 100 } : u));
            onUploadComplete();

        } catch (error: any) {
            if (error.name === 'AbortError' || error.message === 'Cancelled') {
                console.log('Upload cancelled');
            } else {
                console.error(error);
                setUploads(prev => prev.map(u => u.id === id ? { ...u, status: 'error' } : u));
            }
        }
    };

    // Expose drop handler to parent via ref or context? 
    // For simplicity, we'll attach a global drag/drop listener or just a button for now.
    // Actually, let's just render a hidden input and a trigger in the main UI, 
    // but for this component, we just manage the list.
    // We'll export a hook or helper to trigger uploads.

    // Wait, to make it easier, let's just make this component accept files via props or context?
    // Better: This component is just the UI. The parent controls adding files.
    // But for now, let's put a "New File" button here or in the parent.
    // Let's assume the parent passes a ref or we use an event bus.
    // For this iteration, I'll export a helper function if I can, but React components don't work that way easily.
    // I'll make a global context or just pass the `addUpload` function up if I could.

    // Let's just put a hidden file input here and a floating button.

    return (
        <div className="fixed bottom-4 right-4 w-80 bg-white shadow-xl rounded-lg overflow-hidden border border-gray-200 z-50">
            <div
                className="bg-blue-600 text-white p-3 flex justify-between items-center cursor-pointer"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <h3 className="font-semibold">Uploads ({uploads.filter(u => u.status === 'uploading').length})</h3>
                <span>{isExpanded ? '▼' : '▲'}</span>
            </div>

            {isExpanded && (
                <div className="max-h-60 overflow-y-auto p-2">
                    {uploads.length === 0 && <p className="text-gray-500 text-sm text-center py-2">No active uploads</p>}
                    {uploads.map(u => (
                        <div key={u.id} className="mb-2 p-2 bg-gray-50 rounded text-sm">
                            <div className="flex justify-between mb-1">
                                <span className="truncate w-2/3" title={u.file.name}>{u.file.name}</span>
                                <div className="flex items-center space-x-2">
                                    <span className={`text-xs ${u.status === 'error' ? 'text-red-500' : u.status === 'cancelled' ? 'text-gray-500' : 'text-gray-500'}`}>
                                        {u.status === 'error' ? 'Failed' : u.status === 'cancelled' ? 'Cancelled' : `${u.progress}%`}
                                    </span>
                                    {u.status === 'uploading' && (
                                        <button
                                            onClick={() => cancelUpload(u.id)}
                                            className="text-xs text-red-500 hover:text-red-700"
                                        >
                                            ✕
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-1.5">
                                <div
                                    className={`h-1.5 rounded-full ${u.status === 'error' ? 'bg-red-500' : u.status === 'cancelled' ? 'bg-gray-400' : 'bg-blue-600'}`}
                                    style={{ width: `${u.progress}%` }}
                                ></div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Hidden Input for triggering uploads from parent via ID */}
            <input
                type="file"
                id="file-upload-input"
                className="hidden"
                multiple
                onChange={handleFileSelect}
            />
        </div>
    );
}

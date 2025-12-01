'use client';

import { useState, useEffect } from 'react';

interface FilePreviewProps {
    file: {
        id: string;
        name: string;
        mimeType: string;
        thumbnailLink?: string;
    };
    userId: string;
    onClose: () => void;
}

export default function FilePreview({ file, userId, onClose }: FilePreviewProps) {
    const [content, setContent] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isImage = file.mimeType.startsWith('image/');
    const isText = file.mimeType.startsWith('text/') || file.mimeType === 'application/json' || file.mimeType === 'application/javascript';

    useEffect(() => {
        if (isImage) {
            // For images, we can use the thumbnailLink (high res if available) or fetch blob
            // Drive API thumbnailLink might be small. Let's try to fetch the file content as blob for full res.
            fetchContent('blob');
        } else if (isText) {
            fetchContent('text');
        }
    }, [file]);

    const fetchContent = async (type: 'text' | 'blob') => {
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:4000/files/${file.id}/download`, {
                headers: { 'x-user-id': userId }
            });
            if (!res.ok) throw new Error('Failed to load content');

            if (type === 'text') {
                const text = await res.text();
                setContent(text);
            } else {
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                setContent(url);
            }
        } catch (err) {
            setError('Failed to preview file');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50" onClick={onClose}>
            <div className="bg-white p-4 rounded-lg shadow-xl max-w-4xl max-h-[90vh] overflow-auto relative" onClick={e => e.stopPropagation()}>
                <button onClick={onClose} className="absolute top-2 right-2 text-gray-500 hover:text-gray-700">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>

                <h2 className="text-xl font-bold mb-4 pr-8 truncate">{file.name}</h2>

                <div className="flex justify-center items-center min-h-[200px]">
                    {loading && <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>}
                    {error && <p className="text-red-500">{error}</p>}

                    {!loading && !error && (
                        <>
                            {isImage && content && (
                                <img src={content} alt={file.name} className="max-w-full max-h-[70vh] object-contain" />
                            )}
                            {isText && content && (
                                <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto w-full max-h-[70vh] whitespace-pre-wrap">
                                    {content}
                                </pre>
                            )}
                            {!isImage && !isText && (
                                <div className="text-center">
                                    <p className="text-gray-500 mb-4">Preview not available for this file type.</p>
                                    <a
                                        href={`http://localhost:4000/files/${file.id}/download`}
                                        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                                        download
                                    >
                                        Download File
                                    </a>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

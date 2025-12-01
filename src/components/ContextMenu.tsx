'use client';

import { useEffect, useRef } from 'react';

interface ContextMenuProps {
    x: number;
    y: number;
    onClose: () => void;
    onRename: () => void;
    onDelete: () => void;
    onDownload: () => void;
    fileId: string;
}

export default function ContextMenu({ x, y, onClose, onRename, onDelete, onDownload, fileId }: ContextMenuProps) {
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    return (
        <div
            ref={menuRef}
            className="fixed bg-white shadow-lg rounded border border-gray-200 py-1 z-50 min-w-[150px]"
            style={{ top: y, left: x }}
        >
            <button
                onClick={onRename}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm text-gray-700"
            >
                Rename
            </button>
            <button
                onClick={onDownload}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm text-gray-700"
            >
                Download
            </button>
            <div className="border-t border-gray-100 my-1"></div>
            <button
                onClick={onDelete}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm text-red-600"
            >
                Delete
            </button>
        </div>
    );
}

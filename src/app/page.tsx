'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import UploadManager from '@/components/UploadManager';
import ContextMenu from '@/components/ContextMenu';
import SettingsModal from '@/components/SettingsModal';
import FilePreview from '@/components/FilePreview';
import { useDebounce } from 'use-debounce';

interface FileItem {
  id: string;
  name: string;
  mimeType: string;
  iconLink: string;
}

function DriveContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [parentId, setParentId] = useState<string>('root');

  // Context Menu State
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; fileId: string } | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [debouncedSearch] = useDebounce(searchQuery, 500);

  useEffect(() => {
    const urlUserId = searchParams.get('userId');
    if (urlUserId) {
      setUserId(urlUserId);
      localStorage.setItem('userId', urlUserId);
    } else {
      const storedUserId = localStorage.getItem('userId');
      if (storedUserId) {
        setUserId(storedUserId);
      } else {
        router.push('/login');
      }
    }
  }, [searchParams, router]);

  const fetchFiles = async (currentParentId: string = parentId, search?: string) => {
    if (!userId) return;
    try {
      setLoading(true);
      let url = `http://localhost:4000/files?parentId=${currentParentId}`;
      if (search) {
        url += `&search=${encodeURIComponent(search)}`;
      }
      const res = await fetch(url, {
        headers: { 'x-user-id': userId },
      });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      setFiles(data.files || []);
    } catch (error) {
      console.error('Failed to fetch files', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchFiles(parentId, debouncedSearch);
    }
  }, [userId, parentId, debouncedSearch]);

  const handleCreateFolder = async () => {
    const name = prompt('Folder name:');
    if (!name || !userId) return;

    try {
      await fetch('http://localhost:4000/files/folder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId,
        },
        body: JSON.stringify({ name, parentId }),
      });
      fetchFiles();
    } catch (error) {
      console.error('Failed to create folder', error);
    }
  };

  const handleRename = async (fileId: string) => {
    const name = prompt('New name:');
    if (!name || !userId) return;

    try {
      await fetch(`http://localhost:4000/files/${fileId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
        body: JSON.stringify({ name }),
      });
      fetchFiles();
    } catch (error) {
      console.error('Rename failed:', error);
    }
  };

  const handleDelete = async (fileId: string) => {
    if (!confirm('Are you sure?') || !userId) return;

    try {
      await fetch(`http://localhost:4000/files/${fileId}`, {
        method: 'DELETE',
        headers: { 'x-user-id': userId },
      });
      fetchFiles();
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  const handleDownload = async (fileId: string) => {
    if (!userId) return;
    // Trigger download by opening in new tab or creating a link
    window.open(`http://localhost:4000/files/${fileId}/download?x-user-id=${userId}`, '_blank');
  };

  const handleContextMenu = (e: React.MouseEvent, fileId: string) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, fileId });
  };

  const handleFileClick = (file: FileItem) => {
    if (file.mimeType === 'application/vnd.google-apps.folder') {
      setParentId(file.id);
    }
  };

  if (!userId) return null;

  return (
    <div
      className="min-h-screen bg-gray-50 p-8"
      onClick={() => setContextMenu(null)}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          // We need to trigger upload manager.
          // Since UploadManager is a child, we can't easily call its method unless we lift state or use a ref.
          // For simplicity, let's just expose a global event or context, OR better:
          // Pass the files to UploadManager via a prop if it supports it, OR
          // Just handle the upload logic here? No, UploadManager handles resumable uploads.
          // Let's use a simple event bus or just pass a ref.
          // Actually, let's just dispatch a custom event that UploadManager listens to.
          const event = new CustomEvent('file-drop', { detail: e.dataTransfer.files });
          window.dispatchEvent(event);
        }
      }}
    >
      <header className="mb-8 flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <input
            type="text"
            placeholder="Search files..."
            className="p-2 border rounded text-sm w-64"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <h1 className="text-3xl font-bold text-gray-800">My Drive</h1>
          {parentId !== 'root' && (
            <button onClick={() => setParentId('root')} className="text-blue-600 hover:underline">
              Back to Root
            </button>
          )}
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={handleCreateFolder}
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          >
            New Folder
          </button>

          <label
            htmlFor="file-upload-input"
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 cursor-pointer"
          >
            Upload File
          </label>
          <button
            onClick={() => setShowSettings(true)}
            className="text-gray-600 hover:text-gray-800"
          >
            Settings
          </button>
          <button
            onClick={() => {
              localStorage.removeItem('userId');
              router.push('/login');
            }}
            className="text-red-600 hover:text-red-800"
          >
            Logout
          </button>
        </div>
      </header>

      {loading ? (
        <div className="text-center py-10">Loading...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {files.map((file) => (
            <div
              key={file.id}
              className="p-4 bg-white rounded-lg shadow hover:shadow-md cursor-pointer flex flex-col items-center justify-center text-center border border-gray-100 relative group"
              onContextMenu={(e) => handleContextMenu(e, file.id)}
              onDoubleClick={() => {
                if (file.mimeType === 'application/vnd.google-apps.folder') {
                  setParentId(file.id);
                } else {
                  setPreviewFile(file);
                }
              }}
            >
              <img src={file.iconLink} alt="" className="w-6 h-6" />
              <span className="truncate flex-1">{file.name}</span>
            </div>
          ))}
        </div>
      )}

      <UploadManager
        userId={userId}
        parentId={parentId}
        onUploadComplete={() => fetchFiles(parentId, debouncedSearch)}
      />

      {showSettings && (
        <SettingsModal
          userId={userId}
          onClose={() => setShowSettings(false)}
        />
      )}

      {previewFile && (
        <FilePreview
          file={previewFile}
          userId={userId}
          onClose={() => setPreviewFile(null)}
        />
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          fileId={contextMenu.fileId}
          onClose={() => setContextMenu(null)}
          onRename={() => {
            handleRename(contextMenu.fileId);
            setContextMenu(null);
          }}
          onDelete={() => {
            handleDelete(contextMenu.fileId);
            setContextMenu(null);
          }}
          onDownload={() => {
            handleDownload(contextMenu.fileId);
            setContextMenu(null);
          }}
        />
      )}
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <DriveContent />
    </Suspense>
  );
}

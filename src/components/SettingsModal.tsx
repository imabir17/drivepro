'use client';

import { useState } from 'react';

interface SettingsModalProps {
    userId: string;
    onClose: () => void;
}

export default function SettingsModal({ userId, onClose }: SettingsModalProps) {
    const [token, setToken] = useState<string | null>(null);

    const generateToken = async () => {
        try {
            const res = await fetch('http://localhost:4000/auth/mount-token', {
                method: 'POST',
                headers: { 'x-user-id': userId },
            });
            const data = await res.json();
            setToken(data.token);
        } catch (error) {
            console.error('Failed to generate token');
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-xl w-96">
                <h2 className="text-xl font-bold mb-4">Connect to PC (WebDAV)</h2>
                <p className="text-sm text-gray-600 mb-4">
                    Mount your drive as a network disk on your computer.
                </p>

                <div className="mb-4">
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Server URL</label>
                    <input
                        readOnly
                        value="http://localhost:4000/webdav"
                        className="w-full p-2 border rounded bg-gray-100 text-sm"
                        onClick={(e) => e.currentTarget.select()}
                    />
                </div>

                <div className="mb-6">
                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Mount Token (Password)</label>
                    {token ? (
                        <div className="flex flex-col space-y-2">
                            <input
                                readOnly
                                value={token}
                                className="w-full p-2 border rounded bg-gray-100 text-sm font-mono"
                                onClick={(e) => e.currentTarget.select()}
                            />
                            <p className="text-xs text-red-500">Keep this secret! It acts as your password.</p>
                        </div>
                    ) : (
                        <button
                            onClick={generateToken}
                            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
                        >
                            Generate Token
                        </button>
                    )}
                </div>

                <div className="flex justify-end">
                    <button
                        onClick={onClose}
                        className="text-gray-600 hover:text-gray-800"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

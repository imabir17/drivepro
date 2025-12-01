'use client';

import { useState } from 'react';

export default function LoginPage() {
    const handleLogin = async () => {
        try {
            const res = await fetch('http://localhost:4000/auth/google/url');
            const data = await res.json();
            window.location.href = data.url;
        } catch (error) {
            console.error('Login failed:', error);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-100">
            <div className="p-8 bg-white rounded-lg shadow-md">
                <h1 className="text-2xl font-bold mb-6 text-center">DrivePro Login</h1>
                <button
                    onClick={handleLogin}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition"
                >
                    Sign in with Google
                </button>
            </div>
        </div>
    );
}

'use client';

import { useAuth } from '@clerk/nextjs';
import { useState } from 'react';

export function GetToken() {
  const { getToken } = useAuth();
  const [token, setToken] = useState('');

  const handleGetToken = async () => {
    const t = await getToken({ template: "backend" }); // <-- critical
    setToken(t || '');
    navigator.clipboard.writeText(t || '');
    alert('Backend token copied!');
  };

  return (
    <div className="p-4 border rounded">
      <button onClick={handleGetToken} className="px-4 py-2 bg-blue-500 text-white rounded">
        Get API Token
      </button>
      {token && (
        <div className="mt-4 p-2 bg-gray-100 rounded break-all text-xs">
          {token}
        </div>
      )}
    </div>
  );
}

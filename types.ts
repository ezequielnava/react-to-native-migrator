export enum MigrationStatus {
  IDLE = 'IDLE',
  PENDING = 'PENDING',
  ANALYZING = 'ANALYZING',
  CONVERTING = 'CONVERTING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface MigrationResult {
  nativeCode: string;
  explanation: string;
  breakingChanges: string[];
  importsToAdd: string[];
}

export interface ProjectFile {
  id: string;
  name: string;
  content: string;
  status: MigrationStatus;
  result: MigrationResult | null;
}

export const SAMPLE_PROJECT: ProjectFile[] = [
  {
    id: '1',
    name: 'App.tsx',
    status: MigrationStatus.IDLE,
    result: null,
    content: `import React from 'react';
import UserCard from './components/UserCard';

export default function App() {
  return (
    <div className="app-container" style={{ padding: 20 }}>
      <h1>My Application</h1>
      <UserCard name="Alice" />
      <UserCard name="Bob" />
    </div>
  );
}`
  },
  {
    id: '2',
    name: 'components/UserCard.tsx',
    status: MigrationStatus.IDLE,
    result: null,
    content: `import React, { useState } from 'react';

export default function UserCard({ name }) {
  const [isActive, setIsActive] = useState(false);

  return (
    <div className="card" style={{ border: '1px solid #ccc', margin: '10px 0', padding: 10 }}>
      <div className="header">
        <img src="https://picsum.photos/50/50" alt="Avatar" />
        <h3>{name}</h3>
      </div>
      <button onClick={() => setIsActive(!isActive)}>
        {isActive ? 'Active' : 'Inactive'}
      </button>
    </div>
  );
}`
  },
  {
    id: '3',
    name: 'utils/api.js',
    status: MigrationStatus.IDLE,
    result: null,
    content: `export const fetchUserData = async () => {
  const response = await fetch('https://api.example.com/users');
  if (!response.ok) {
    throw new Error('Network response was not ok');
  }
  return response.json();
};

export const getWindowWidth = () => {
  return window.innerWidth;
};`
  }
];
import React, { useRef } from 'react';
import { 
  FileText, 
  Trash2, 
  Plus, 
  Play, 
  CheckCircle, 
  AlertTriangle, 
  Loader2, 
  FolderOpen,
  CloudUpload
} from 'lucide-react';
import { ProjectFile, MigrationStatus } from '../types';
import { Button } from './Button';

interface FileSidebarProps {
  files: ProjectFile[];
  activeFileId: string | null;
  onSelectFile: (id: string) => void;
  onAddFile: () => void;
  onDeleteFile: (id: string) => void;
  onMigrateAll: () => void;
  onUploadFiles: (files: FileList) => void;
  isMigrating: boolean;
}

export const FileSidebar: React.FC<FileSidebarProps> = ({
  files,
  activeFileId,
  onSelectFile,
  onAddFile,
  onDeleteFile,
  onMigrateAll,
  onUploadFiles,
  isMigrating
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUploadFiles(e.target.files);
    }
    // Reset input so same folder can be selected again if needed
    if (e.target.value) e.target.value = '';
  };

  const getStatusIcon = (status: MigrationStatus) => {
    switch (status) {
      case MigrationStatus.COMPLETED:
        return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      case MigrationStatus.ERROR:
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
      case MigrationStatus.ANALYZING:
      case MigrationStatus.CONVERTING:
        return <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />;
      default:
        return <div className="w-4 h-4" />; // Spacer
    }
  };

  return (
    <div className="w-64 bg-[#0b1120] border-r border-slate-800 flex flex-col h-full">
      <div className="p-4 border-b border-slate-800 space-y-3">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center">
          <FolderOpen className="w-4 h-4 mr-2" />
          Project Workspace
        </h2>
        
        {/* Hidden Input for Directory Selection */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          {...({ webkitdirectory: "", directory: "" } as any)}
          multiple
        />

        <div className="grid grid-cols-2 gap-2">
           <Button 
            variant="secondary" 
            className="w-full text-xs h-8"
            onClick={() => fileInputRef.current?.click()}
            icon={<CloudUpload className="w-3 h-3" />}
          >
            Import
          </Button>
          <Button 
            variant="secondary" 
            className="w-full text-xs h-8"
            onClick={onAddFile}
            icon={<Plus className="w-3 h-3" />}
          >
            New
          </Button>
        </div>

        <Button 
          variant="primary" 
          className="w-full text-sm py-1.5 h-9" 
          onClick={onMigrateAll}
          disabled={isMigrating || files.length === 0}
          isLoading={isMigrating}
          icon={!isMigrating && <Play className="w-3 h-3 fill-current" />}
        >
          {isMigrating ? 'Migrating...' : 'Migrate Project'}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {files.map((file) => (
          <div
            key={file.id}
            onClick={() => onSelectFile(file.id)}
            className={`group flex items-center justify-between px-4 py-2 mx-2 rounded-md cursor-pointer transition-colors ${
              activeFileId === file.id
                ? 'bg-blue-600/10 text-blue-400'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <div className="flex items-center min-w-0">
              <FileText className={`w-4 h-4 mr-3 flex-shrink-0 ${
                activeFileId === file.id ? 'text-blue-400' : 'text-slate-500'
              }`} />
              <span className="text-sm truncate font-medium" title={file.name}>{file.name}</span>
            </div>
            
            <div className="flex items-center space-x-2 pl-2">
              {getStatusIcon(file.status)}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteFile(file.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded text-slate-500 hover:text-red-400 transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
        
        {files.length === 0 && (
          <div className="px-6 py-8 text-center flex flex-col items-center">
            <FolderOpen className="w-8 h-8 text-slate-700 mb-2" />
            <p className="text-xs text-slate-500 mb-2">Workspace is empty.</p>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="text-xs text-blue-400 hover:text-blue-300 underline"
            >
              Upload a folder
            </button>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-slate-800 text-[10px] text-slate-600 text-center">
        Supports .js, .jsx, .ts, .tsx, .css
      </div>
    </div>
  );
};
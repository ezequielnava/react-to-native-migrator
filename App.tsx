import React, { useState, useCallback } from 'react';
import { 
  Check, 
  Copy, 
  AlertTriangle, 
  FileCode2, 
  Info,
  Wand2,
  Code,
  Smartphone,
  Globe
} from 'lucide-react';
import { Button } from './components/Button';
import { FileSidebar } from './components/FileSidebar';
import { migrateCodeToNative } from './services/geminiService';
import { MigrationResult, MigrationStatus, ProjectFile, SAMPLE_PROJECT } from './types';

const App: React.FC = () => {
  const [files, setFiles] = useState<ProjectFile[]>(SAMPLE_PROJECT);
  const [activeFileId, setActiveFileId] = useState<string | null>(SAMPLE_PROJECT[0].id);
  const [activeTab, setActiveTab] = useState<'preview' | 'explanation'>('preview');
  const [copied, setCopied] = useState(false);
  const [isMigratingProject, setIsMigratingProject] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const activeFile = files.find(f => f.id === activeFileId);

  // --- FILE MANAGEMENT ---

  const handleAddFile = () => {
    const newFile: ProjectFile = {
      id: Date.now().toString(),
      name: `NewComponent${files.length + 1}.tsx`,
      content: '// Paste your code here\n',
      status: MigrationStatus.IDLE,
      result: null
    };
    setFiles(prev => [...prev, newFile]);
    setActiveFileId(newFile.id);
  };

  const handleDeleteFile = (id: string) => {
    const newFiles = files.filter(f => f.id !== id);
    setFiles(newFiles);
    if (activeFileId === id) {
      setActiveFileId(newFiles[0]?.id || null);
    }
  };

  const updateFileContent = (id: string, content: string) => {
    setFiles(files.map(f => 
      f.id === id ? { ...f, content, status: MigrationStatus.IDLE, result: null } : f
    ));
  };
  
  const updateFileName = (id: string, name: string) => {
    setFiles(files.map(f => 
      f.id === id ? { ...f, name } : f
    ));
  };

  const updateFileStatus = (id: string, status: MigrationStatus, result: MigrationResult | null = null) => {
    setFiles(prev => prev.map(f => 
      f.id === id ? { ...f, status, result: result || f.result } : f
    ));
  };

  // --- UPLOAD LOGIC ---

  const readFileContent = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = (e) => reject(e);
      reader.readAsText(file);
    });
  };

  const handleUploadFiles = async (fileList: FileList) => {
    setIsUploading(true);
    const newFiles: ProjectFile[] = [];
    
    // Extensions to accept
    const allowedExtensions = ['.js', '.jsx', '.ts', '.tsx', '.css', '.json'];
    // Directories to completely ignore
    const ignoredDirs = ['node_modules', '.git', 'dist', 'build', 'coverage', '.next', '.vscode'];

    const fileArray = Array.from(fileList);

    try {
      const promises = fileArray.map(async (file, index) => {
        // webkitRelativePath example: "my-project/src/App.tsx"
        // If uploaded via single file selection, it might be empty, fallback to name.
        const path = file.webkitRelativePath || file.name;
        
        // 1. Filter ignored directories
        // We check if any part of the path is in ignoredDirs
        if (ignoredDirs.some(dir => path.includes(`/${dir}/`) || path.startsWith(`${dir}/`))) {
          return null;
        }

        // 2. Filter allowed extensions
        // Check if file ends with one of the allowed extensions
        if (!allowedExtensions.some(ext => file.name.toLowerCase().endsWith(ext))) {
          return null;
        }

        // 3. Read content
        try {
          const content = await readFileContent(file);
          // 4. Create ProjectFile object
          return {
            id: `${Date.now()}-${index}`,
            name: path,
            content: content,
            status: MigrationStatus.IDLE,
            result: null
          } as ProjectFile;
        } catch (err) {
          console.warn(`Failed to read file: ${file.name}`, err);
          return null;
        }
      });

      const results = await Promise.all(promises);
      const validFiles = results.filter((f): f is ProjectFile => f !== null);

      if (validFiles.length > 0) {
        // Replace current workspace with uploaded project
        setFiles(validFiles);
        setActiveFileId(validFiles[0].id);
      } else {
        alert("No valid code files found in the selected folder.");
      }

    } catch (error) {
      console.error("Error processing files:", error);
      alert("An error occurred while uploading files.");
    } finally {
      setIsUploading(false);
    }
  };

  // --- MIGRATION LOGIC ---

  const handleMigrateSingle = async (id: string) => {
    const file = files.find(f => f.id === id);
    if (!file || !file.content.trim()) return;

    updateFileStatus(id, MigrationStatus.ANALYZING);
    // Simulate thinking delay
    await new Promise(resolve => setTimeout(resolve, 800));
    updateFileStatus(id, MigrationStatus.CONVERTING);

    try {
      const result = await migrateCodeToNative(file.content, file.name);
      updateFileStatus(id, MigrationStatus.COMPLETED, result);
    } catch (error) {
      console.error(error);
      updateFileStatus(id, MigrationStatus.ERROR);
    }
  };

  const handleMigrateAll = async () => {
    setIsMigratingProject(true);
    
    // Process strictly sequentially to avoid rate limits and ensures order
    for (const file of files) {
      // Skip files that are already completed to allow resuming
      if (file.status !== MigrationStatus.COMPLETED) {
        setActiveFileId(file.id); 
        await handleMigrateSingle(file.id);
      }
    }

    setIsMigratingProject(false);
  };

  // --- UI UTILS ---

  const copyToClipboard = useCallback(() => {
    if (activeFile?.result?.nativeCode) {
      navigator.clipboard.writeText(activeFile.result.nativeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [activeFile?.result]);

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="border-b border-slate-800 bg-[#0f172a]/80 backdrop-blur-md sticky top-0 z-50 shrink-0">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 p-1.5 rounded-lg">
              <Wand2 className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-300">
              React to Native Migrator
            </h1>
          </div>
          <div className="flex items-center space-x-4 text-xs font-medium text-slate-400">
             <span className="bg-slate-800 px-2 py-1 rounded">
                {isUploading ? 'Uploading Project...' : `${files.length} Files Loaded`}
             </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* Left Sidebar: File Explorer */}
        <FileSidebar 
          files={files}
          activeFileId={activeFileId}
          onSelectFile={setActiveFileId}
          onAddFile={handleAddFile}
          onDeleteFile={handleDeleteFile}
          onMigrateAll={handleMigrateAll}
          onUploadFiles={handleUploadFiles}
          isMigrating={isMigratingProject || isUploading}
        />

        {/* Editor & Preview Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#0f172a]">
          {activeFile ? (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              
              {/* File Header */}
              <div className="h-12 border-b border-slate-800 flex items-center justify-between px-4 bg-slate-900/50">
                 <div className="flex items-center flex-1 max-w-md">
                   <input 
                     type="text" 
                     value={activeFile.name}
                     onChange={(e) => updateFileName(activeFile.id, e.target.value)}
                     className="bg-transparent border border-transparent hover:border-slate-700 focus:border-blue-500 rounded px-2 py-1 text-sm font-mono text-slate-200 w-full focus:outline-none transition-colors"
                   />
                 </div>
                 <div className="flex items-center space-x-2">
                   <Button 
                     variant="primary" 
                     className="h-8 text-xs" 
                     onClick={() => handleMigrateSingle(activeFile.id)}
                     isLoading={activeFile.status === MigrationStatus.ANALYZING || activeFile.status === MigrationStatus.CONVERTING}
                     disabled={!activeFile.content.trim()}
                   >
                     Migrate File
                   </Button>
                 </div>
              </div>

              {/* Split View */}
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
                
                {/* Source Input */}
                <div className="flex flex-col min-h-0 bg-[#0f172a]">
                   <div className="px-4 py-2 border-b border-slate-800 bg-slate-900/30 flex justify-between items-center">
                      <span className="text-xs font-medium text-slate-400 flex items-center">
                        <Globe className="w-3 h-3 mr-1.5" /> Web Source
                      </span>
                      <span className="text-xs text-slate-600">Editable</span>
                   </div>
                   <div className="flex-1 relative group">
                    <textarea
                      value={activeFile.content}
                      onChange={(e) => updateFileContent(activeFile.id, e.target.value)}
                      placeholder="// Paste your React component code here..."
                      className="w-full h-full bg-transparent p-4 resize-none focus:outline-none code-font text-sm leading-6 text-slate-300 placeholder-slate-700"
                      spellCheck={false}
                    />
                  </div>
                </div>

                {/* Native Output */}
                <div className="flex flex-col min-h-0 bg-[#0b1120] relative">
                   <div className="px-4 py-2 border-b border-slate-800 bg-slate-900/30 flex justify-between items-center">
                      <div className="flex space-x-2">
                         <span className="text-xs font-medium text-slate-400 flex items-center mr-2">
                            <Smartphone className="w-3 h-3 mr-1.5" /> Native Output
                         </span>
                         <div className="flex bg-slate-800/50 rounded p-0.5">
                           <button
                             onClick={() => setActiveTab('preview')}
                             className={`px-2 py-0.5 text-[10px] uppercase font-bold rounded transition-colors ${activeTab === 'preview' ? 'bg-slate-700 text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
                           >
                             Code
                           </button>
                           <button
                             onClick={() => setActiveTab('explanation')}
                             className={`px-2 py-0.5 text-[10px] uppercase font-bold rounded transition-colors ${activeTab === 'explanation' ? 'bg-slate-700 text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
                           >
                             Report
                           </button>
                         </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        className="h-6 w-6 p-0 text-slate-400" 
                        onClick={copyToClipboard}
                        disabled={!activeFile.result}
                        title="Copy"
                      >
                         {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </Button>
                   </div>
                   
                   <div className="flex-1 overflow-auto relative">
                      {!activeFile.result && activeFile.status === MigrationStatus.IDLE && (
                         <div className="absolute inset-0 flex items-center justify-center text-slate-600">
                           <div className="text-center">
                              <Code className="w-10 h-10 mx-auto mb-2 opacity-20" />
                              <p className="text-sm">Waiting to migrate...</p>
                           </div>
                         </div>
                      )}

                      {activeFile.status === MigrationStatus.ERROR && (
                        <div className="absolute inset-0 flex items-center justify-center text-red-400 p-8 text-center">
                          <div>
                            <AlertTriangle className="w-10 h-10 mx-auto mb-3" />
                            <p className="text-sm font-medium">Migration failed for this file.</p>
                          </div>
                        </div>
                      )}
                      
                      {activeFile.result && (
                        activeTab === 'preview' ? (
                          <div className="p-4">
                             <pre className="code-font text-sm text-slate-300 leading-6 whitespace-pre-wrap break-all">
                              {activeFile.result.nativeCode}
                             </pre>
                          </div>
                        ) : (
                          <div className="p-6 space-y-6">
                            <section>
                              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-2 flex items-center">
                                <Info className="w-3 h-3 mr-2 text-blue-400" /> 
                                Analysis
                              </h3>
                              <p className="text-slate-400 text-sm leading-relaxed whitespace-pre-wrap border-l-2 border-slate-700 pl-3">
                                {activeFile.result.explanation}
                              </p>
                            </section>

                            {activeFile.result.breakingChanges.length > 0 && (
                              <section>
                                <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center">
                                  <AlertTriangle className="w-3 h-3 mr-2" />
                                  Attention Required
                                </h3>
                                <ul className="space-y-1">
                                  {activeFile.result.breakingChanges.map((item, idx) => (
                                    <li key={idx} className="flex items-start text-xs text-slate-400 bg-amber-500/5 p-2 rounded border border-amber-500/10">
                                      <span className="w-1 h-1 rounded-full bg-amber-500 mt-1.5 mr-2 shrink-0" />
                                      {item}
                                    </li>
                                  ))}
                                </ul>
                              </section>
                            )}

                            {activeFile.result.importsToAdd.length > 0 && (
                              <section>
                                <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center">
                                  <Smartphone className="w-3 h-3 mr-2" />
                                  Dependencies
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                  {activeFile.result.importsToAdd.map((lib, idx) => (
                                    <span key={idx} className="px-2 py-1 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded text-[10px] font-mono">
                                      {lib}
                                    </span>
                                  ))}
                                </div>
                              </section>
                            )}
                          </div>
                        )
                      )}
                   </div>
                </div>

              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-600">
               <div className="text-center">
                 <FileCode2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
                 <p className="text-sm">Select a file from the sidebar or add a new one.</p>
               </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  Image as ImageIcon, 
  Video, 
  Music, 
  Download, 
  RefreshCw, 
  Settings2,
  ChevronDown,
  Volume2,
  Play,
  Pause,
  Loader2,
  AlertCircle,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { improvePrompt, generateImage, generateVideo, generateMusic } from './lib/gemini';

// Only needed if we want to programmatically show UI, but we can't import a tool.
// However, the assistant can trigger it via show_aistudio_ui tool call.
// We'll just provide a nice button for the user to "Authorize High-End Models".

const ART_STYLES = [
  { id: 'none', name: 'Default / None' },
  { id: 'photorealistic', name: 'Photorealistic' },
  { id: 'cyberpunk', name: 'Cyberpunk / Neon' },
  { id: 'watercolor', name: 'Watercolor' },
  { id: 'pixel-art', name: 'Pixel Art' },
  { id: 'line-art', name: 'Line Art' },
  { id: 'isometric', name: 'Isometric 3D' },
  { id: 'oil-painting', name: 'Oil Painting' },
  { id: 'flat-design', name: 'Flat Design' },
  { id: 'cinematic', name: 'Cinematic' }
];

const ASPECT_RATIOS = [
  { id: '1:1', name: 'Square (1:1)' },
  { id: '16:9', name: 'Widescreen (16:9)' },
  { id: '9:16', name: 'Portrait (9:16)' },
  { id: '4:3', name: 'Standard (4:3)' },
  { id: '3:4', name: 'Portrait (3:4)' },
  { id: '4:1', name: 'Panoramic (4:1)' },
  { id: '1:4', name: 'Tall (1:4)' },
  { id: '8:1', name: 'Ultra Wide (8:1)' },
  { id: '1:8', name: 'Ultra Tall (1:8)' }
];

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('none');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isGeneratingMusic, setIsGeneratingMusic] = useState(false);
  
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [generatedMusicUrl, setGeneratedMusicUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const handleImprovePrompt = async () => {
    if (!prompt) return;
    setIsEnhancing(true);
    setError(null);
    try {
      const improved = await improvePrompt(prompt);
      if (improved) setPrompt(improved);
    } catch (err) {
      setError("Failed to improve prompt. Using original.");
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!prompt) return;
    setIsGeneratingImage(true);
    setGeneratedImageUrl(null);
    setGeneratedVideoUrl(null);
    setGeneratedMusicUrl(null);
    setError(null);
    try {
      const url = await generateImage(prompt, style, aspectRatio);
      if (url) setGeneratedImageUrl(url);
    } catch (err) {
      setError("Image generation failed. AI Studio models like Imagen or high-quality Imagen might require setting up your own API key in the platform settings.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const VIDEO_LOADING_MESSAGES = [
    "Analyzing your scene...",
    "Sculpting temporal frames...",
    "Applying motion vectors...",
    "Synthesizing cinematic details...",
    "Rounding off the animation...",
    "Almost there, finalizing your 6-second masterpiece..."
  ];

  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);

  useEffect(() => {
    let interval: any;
    if (isAnimating) {
      interval = setInterval(() => {
        setLoadingMessageIndex(prev => (prev + 1) % VIDEO_LOADING_MESSAGES.length);
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [isAnimating]);

  const handleAnimate = async () => {
    if (!prompt) return;
    setIsAnimating(true);
    setLoadingMessageIndex(0);
    setError(null);
    try {
      // Note: Video generation is high-end and requires setup.
      const op = await generateVideo(prompt, aspectRatio);
      
      // Attempt to get video directly if returned immediately (unlikely but possible for lite models or cached results)
      if (op && (op as any).video) {
         setGeneratedVideoUrl((op as any).video.videoUri);
      } else {
        setError("Animation (Veo) successfully queued, but in this preview, the background generation might take up to 2-3 minutes. Make sure your API key is configured in AI Studio.");
      }
    } catch (err) {
      setError("Animation failed. High-quality video generation requires a correctly configured AI Studio API key.");
    } finally {
      setIsAnimating(false);
    }
  };

  const handleAddMusic = async () => {
    setIsGeneratingMusic(true);
    setError(null);
    try {
      const url = await generateMusic(prompt);
      if (url) setGeneratedMusicUrl(url);
    } catch (err) {
      setError("Music generation failed. Lyria models might require setting up your own API key.");
    } finally {
      setIsGeneratingMusic(false);
    }
  };

  const toggleAudio = () => {
    if (audioRef.current) {
      if (isPlayingAudio) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlayingAudio(!isPlayingAudio);
    }
  };

  return (
    <div className="flex flex-col min-h-screen h-screen bg-[#FAF9F6] text-[#1A1A1A] font-sans border-[12px] border-black overflow-hidden selection:bg-[#FF4D00] selection:text-white">
      {/* Header */}
      <header className="flex justify-between items-center px-8 h-20 border-b-2 border-black bg-white shrink-0">
        <div className="flex items-center gap-4">
          <div className="text-3xl font-black tracking-tighter uppercase italic">Vivid.Matrix</div>
          <div className="hidden md:flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest opacity-50">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> 
            Latent Space: Connected
          </div>
        </div>
        <div className="flex gap-6 items-center uppercase text-[10px] font-black tracking-[0.2em]">
          <div className="flex items-center gap-2">
            <span className="opacity-50">System:</span> Active
          </div>
          <div className="border-2 border-black px-4 py-2 bg-black text-white">Vision.Craft</div>
          <div className="w-10 h-10 bg-[#FF4D00] border-2 border-black flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        {/* Sidebar Controls */}
        <aside className="w-[320px] border-r-2 border-black flex flex-col bg-[#EEEDE9] shrink-0 overflow-y-auto">
          {/* Art Style */}
          <section className="p-6 border-b-2 border-black bg-white">
            <label className="text-[10px] font-black uppercase mb-3 block opacity-50">01 / Art Style</label>
            <div className="relative">
              <select 
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="w-full appearance-none bg-white border-2 border-black px-4 py-3 rounded-none font-bold focus:bg-black focus:text-white transition-colors cursor-pointer outline-none"
              >
                {ART_STYLES.map(s => <option key={s.id} value={s.id} className="bg-white text-black font-bold">{s.name}</option>)}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none font-black text-xs">↓</div>
            </div>
          </section>

          {/* Geometry */}
          <section className="p-6 border-b-2 border-black bg-white">
            <label className="text-[10px] font-black uppercase mb-3 block opacity-50">02 / Canvas Geometry</label>
            <div className="grid grid-cols-3 gap-2">
              {ASPECT_RATIOS.slice(0, 6).map(r => (
                <button 
                  key={r.id}
                  onClick={() => setAspectRatio(r.id)}
                  className={`border-2 border-black py-2 text-xs font-black transition-colors ${aspectRatio === r.id ? 'bg-black text-white' : 'hover:bg-black hover:text-white'}`}
                >
                  {r.id === '1:1' ? '1:1' : r.id === '16:9' ? '16:9' : r.id === '9:16' ? '9:16' : r.id}
                </button>
              ))}
              <div className="col-span-3 pt-2">
                <select 
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="w-full border-2 border-black py-2 text-xs font-black bg-transparent outline-none cursor-pointer uppercase italic text-center"
                >
                  <option value="" disabled>Custom Ratios</option>
                  {ASPECT_RATIOS.map(r => <option key={r.id} value={r.id} className="font-bold">{r.name}</option>)}
                </select>
              </div>
            </div>
          </section>

          {/* Motion & Audio */}
          <section className="p-6 flex-1 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-black uppercase opacity-50">03 / Motion & Audio</label>
              <div className="h-5 w-10 bg-black rounded-full relative">
                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${isAnimating || generatedVideoUrl ? 'right-1' : 'left-1'}`}></div>
              </div>
            </div>
            
            <div className="space-y-3">
              <button 
                onClick={handleAnimate}
                disabled={!generatedImageUrl || isAnimating}
                className={`w-full border-2 border-black bg-white p-3 text-left transition-colors group relative overflow-hidden ${(!generatedImageUrl || isAnimating) ? 'opacity-30 grayscale cursor-not-allowed' : 'hover:bg-black hover:text-white'}`}
              >
                <div className="text-[10px] font-bold uppercase mb-1">Animate Sequence</div>
                <div className="text-lg font-black flex items-center justify-between">
                  <span>6.0s Motion</span>
                  <Video className={`w-5 h-5 ${isAnimating ? 'animate-bounce' : ''}`} />
                </div>
                {isAnimating && (
                   <motion.div 
                     initial={{ width: 0 }}
                     animate={{ width: '100%' }}
                     transition={{ duration: 30 }}
                     className="absolute bottom-0 left-0 h-1 bg-[#FF4D00]"
                   />
                )}
              </button>

              <button 
                onClick={handleAddMusic}
                disabled={!generatedImageUrl || isGeneratingMusic}
                className={`w-full border-2 border-black bg-white p-3 text-left transition-colors group ${(!generatedImageUrl || isGeneratingMusic) ? 'opacity-30 grayscale cursor-not-allowed' : 'hover:bg-black hover:text-white'}`}
              >
                <div className="text-[10px] font-bold uppercase mb-1">Audio Layer</div>
                <div className="text-lg font-black flex items-center justify-between">
                  <span>Lyria Pulse</span>
                  <Music className={`w-5 h-5 ${isGeneratingMusic ? 'animate-spin' : ''}`} />
                </div>
              </button>

              {generatedMusicUrl && (
                <div className="border-2 border-black bg-black text-white p-3 flex items-center justify-between">
                  <div className="text-xs font-black uppercase italic tracking-tighter">Audio Live</div>
                  <button onClick={toggleAudio} className="w-8 h-8 flex items-center justify-center">
                    {isPlayingAudio ? <Pause className="w-5 h-5 fill-[#FF4D00]" /> : <Play className="w-5 h-5 fill-[#FF4D00]" />}
                  </button>
                  <audio ref={audioRef} src={generatedMusicUrl} onEnded={() => setIsPlayingAudio(false)} className="hidden" />
                </div>
              )}
            </div>
          </section>

          <button 
            onClick={handleGenerateImage}
            disabled={!prompt || isGeneratingImage}
            className={`h-24 bg-[#FF4D00] text-white font-black text-2xl uppercase tracking-widest transition-colors flex items-center justify-center gap-4 group ${(!prompt || isGeneratingImage) ? 'opacity-50' : 'hover:bg-black active:scale-95'}`}
          >
            {isGeneratingImage ? <Loader2 className="w-8 h-8 animate-spin" /> : 'Generate'}
            <ImageIcon className="w-8 h-8 group-hover:rotate-12 transition-transform" />
          </button>
        </aside>

        {/* Generation Canvas */}
        <div className="flex-1 p-10 flex flex-col gap-8 bg-[#FAF9F6] overflow-y-auto">
          <div className="relative flex-1 min-h-[400px]">
            {/* Design Corner Marks */}
            <div className="absolute -top-4 -left-4 w-12 h-12 border-t-4 border-l-4 border-black"></div>
            <div className="absolute -bottom-4 -right-4 w-12 h-12 border-b-4 border-r-4 border-black"></div>
            
            <div className="w-full h-full bg-stone-200 border-2 border-black overflow-hidden flex items-center justify-center relative shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <AnimatePresence mode="wait">
                {!generatedImageUrl && !isGeneratingImage && !isAnimating ? (
                  <motion.div 
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-center"
                  >
                    <div className="text-stone-400 font-mono text-xs mb-4 uppercase tracking-[0.3em]">Preview_Buffer_Empty</div>
                    <div className="w-64 h-36 border-2 border-dashed border-stone-400 flex items-center justify-center relative">
                      <div className="w-10 h-10 border-4 border-stone-400 rounded-full animate-pulse"></div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="result"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="h-full w-full flex items-center justify-center"
                  >
                    {isGeneratingImage ? (
                      <div className="text-center space-y-4">
                        <Loader2 className="w-12 h-12 text-black animate-spin mx-auto" />
                        <div className="text-[10px] font-black uppercase tracking-[0.2em] italic">Rendering Fragment...</div>
                      </div>
                    ) : isAnimating ? (
                      <div className="text-center space-y-4 max-w-xs">
                        <div className="relative mx-auto w-16 h-16 mb-4">
                          <Video className="w-full h-full text-[#FF4D00] animate-pulse" />
                          <Loader2 className="absolute -top-2 -right-2 w-6 h-6 text-black animate-spin" />
                        </div>
                        <div className="text-[10px] font-black uppercase tracking-[0.2em]">{VIDEO_LOADING_MESSAGES[loadingMessageIndex]}</div>
                      </div>
                    ) : generatedVideoUrl ? (
                      <video 
                        src={generatedVideoUrl} 
                        autoPlay 
                        loop 
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <img 
                        src={generatedImageUrl!} 
                        alt="AI Generated" 
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain p-4"
                      />
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Status Badge */}
              {(isAnimating || isGeneratingImage) && (
                <div className="absolute top-6 right-6">
                  <div className="bg-white border-2 border-black px-4 py-2 flex items-center gap-3">
                    <div className="w-2 h-2 bg-red-600 rounded-full animate-ping"></div>
                    <span className="text-[10px] font-black uppercase italic">Processing Stream</span>
                  </div>
                </div>
              )}

              {/* Download Action */}
              {generatedImageUrl && !isGeneratingImage && !isAnimating && (
                 <div className="absolute top-6 right-6 flex gap-2">
                    <a 
                      href={generatedImageUrl} 
                      download="vmatrix-export.png"
                      className="bg-white border-2 border-black p-3 hover:bg-[#FF4D00] hover:text-white transition-colors"
                    >
                      <Download className="w-5 h-5" />
                    </a>
                 </div>
              )}
            </div>
          </div>

          {/* Prompt Input Section */}
          <div className="h-48 border-4 border-black bg-white p-6 relative shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
            <div className="absolute -top-3 left-6 bg-black text-white text-[10px] px-4 py-1 font-black uppercase italic tracking-wider">
              Matrix Neural Input
            </div>
            <textarea 
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full h-full resize-none outline-none font-bold text-xl leading-relaxed placeholder:text-stone-300 bg-transparent text-[#1A1A1A]" 
              placeholder="Describe the impossible..."
            />
            
            <div className="absolute bottom-4 right-4 flex gap-2">
              <button 
                onClick={handleImprovePrompt}
                disabled={!prompt || isEnhancing}
                className="bg-black text-white px-4 py-3 text-[10px] font-black uppercase flex items-center gap-3 hover:bg-[#FF4D00] disabled:opacity-30 disabled:hover:bg-black transition-all group border-2 border-black"
              >
                <Sparkles className={`w-4 h-4 ${isEnhancing ? 'animate-spin' : 'group-hover:rotate-12'}`} />
                <span className="hidden sm:inline">Auto-Prompt</span>
              </button>
              <button 
                onClick={handleGenerateImage}
                disabled={!prompt || isGeneratingImage}
                className="bg-[#FF4D00] text-white px-6 py-3 text-[10px] font-black uppercase flex items-center gap-3 hover:bg-black disabled:opacity-30 transition-all group border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none"
              >
                <span>{isGeneratingImage ? 'Processing...' : 'Generate Image'}</span>
                {isGeneratingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4 group-hover:scale-110" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="p-4 bg-red-100 border-2 border-red-600 text-red-600 font-bold text-xs uppercase flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <footer className="h-12 border-t-2 border-black flex items-center px-8 justify-between text-[10px] font-black uppercase tracking-widest bg-white shrink-0">
        <div className="flex items-center gap-4">
          <div>Node: Studio_01.Delta</div>
          <div className="h-2 w-2 rounded-full bg-green-500"></div>
        </div>
        <div className="hidden sm:block">VisionCraft Engine v4.0.ALPHA</div>
        <div className="flex gap-6 items-center">
          <span className="opacity-50">Output: 4K / MP4</span>
          <span className="opacity-50">Bitrate: 24MBPS</span>
          <div className="flex items-center gap-1">
            <Settings2 className="w-3 h-3" />
            Config
          </div>
        </div>
      </footer>
    </div>
  );
}

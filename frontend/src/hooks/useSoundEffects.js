import { useRef, useCallback, useEffect } from 'react';

// Sound URLs (using free sound effects)
const SOUND_URLS = {
  // Battle sounds
  cannon_fire: 'https://assets.mixkit.co/active_storage/sfx/2771/2771-preview.mp3',
  cannon_hit: 'https://assets.mixkit.co/active_storage/sfx/2803/2803-preview.mp3',
  explosion: 'https://assets.mixkit.co/active_storage/sfx/2808/2808-preview.mp3',
  victory: 'https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3',
  defeat: 'https://assets.mixkit.co/active_storage/sfx/2658/2658-preview.mp3',
  
  // UI sounds
  coin: 'https://assets.mixkit.co/active_storage/sfx/2003/2003-preview.mp3',
  upgrade: 'https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3',
  click: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3',
  
  // Ambient
  sea_waves: 'https://assets.mixkit.co/active_storage/sfx/2432/2432-preview.mp3',
  pirate_arr: 'https://assets.mixkit.co/active_storage/sfx/2189/2189-preview.mp3',
};

export const useSoundEffects = () => {
  const audioCache = useRef({});
  const isMuted = useRef(false);
  const volume = useRef(0.5);

  // Preload sounds
  useEffect(() => {
    Object.entries(SOUND_URLS).forEach(([key, url]) => {
      const audio = new Audio(url);
      audio.preload = 'auto';
      audio.volume = volume.current;
      audioCache.current[key] = audio;
    });
  }, []);

  const playSound = useCallback((soundId, options = {}) => {
    if (isMuted.current) return;

    const audio = audioCache.current[soundId];
    if (audio) {
      // Clone for overlapping sounds
      const sound = audio.cloneNode();
      sound.volume = options.volume !== undefined ? options.volume : volume.current;
      
      if (options.loop) {
        sound.loop = true;
      }
      
      sound.play().catch(err => {
        console.log('Audio play failed:', err);
      });
      
      return sound;
    }
  }, []);

  const playSounds = useCallback((soundIds, delay = 500) => {
    soundIds.forEach((id, index) => {
      setTimeout(() => {
        playSound(id);
      }, index * delay);
    });
  }, [playSound]);

  const setMuted = useCallback((muted) => {
    isMuted.current = muted;
  }, []);

  const setVolume = useCallback((vol) => {
    volume.current = Math.max(0, Math.min(1, vol));
    Object.values(audioCache.current).forEach(audio => {
      audio.volume = volume.current;
    });
  }, []);

  const playBattleSequence = useCallback((battleLog, onComplete) => {
    let index = 0;
    
    const playNext = () => {
      if (index >= battleLog.length) {
        if (onComplete) onComplete();
        return;
      }
      
      const log = battleLog[index];
      if (log.sound) {
        playSound(log.sound);
      }
      
      index++;
      setTimeout(playNext, 800);
    };
    
    playNext();
  }, [playSound]);

  return {
    playSound,
    playSounds,
    setMuted,
    setVolume,
    playBattleSequence,
    SOUNDS: Object.keys(SOUND_URLS)
  };
};

export default useSoundEffects;

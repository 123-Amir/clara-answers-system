import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { TranscriptInput } from '../types.js';
import { PATHS } from '../config.js';

/**
 * Load all transcript files from the datasets directory
 */
export async function loadTranscripts(): Promise<TranscriptInput[]> {
  try {
    const transcriptsPath = PATHS.TRANSCRIPTS_DIR;
    const files = await readdir(transcriptsPath);
    
    // Filter for .txt files and sort them
    const txtFiles = files
      .filter(file => file.endsWith('.txt'))
      .sort();

    console.log(`[Loader] Found ${txtFiles.length} transcript files`);

    const transcripts: TranscriptInput[] = [];

    for (const filename of txtFiles) {
      try {
        const filepath = join(transcriptsPath, filename);
        const content = await readFile(filepath, 'utf-8');
        
        transcripts.push({
          filename,
          content,
        });
        
        console.log(`[Loader] Loaded: ${filename} (${content.length} chars)`);
      } catch (error) {
        console.error(`[Loader] Error reading ${filename}:`, error);
      }
    }

    return transcripts;
  } catch (error) {
    console.error('[Loader] Error loading transcripts:', error);
    throw error;
  }
}

import fs from 'fs/promises';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'calls.json');

// Ensure that the file and directories exist
async function ensureDb() {
  try {
    await fs.access(DB_PATH);
  } catch {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify([]));
  }
}

export async function getCalls() {
  await ensureDb();
  try {
    const data = await fs.readFile(DB_PATH, 'utf-8');
    const calls = JSON.parse(data || '[]');
    // Sort by createdAt descending (newest first)
    return calls.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } catch (error) {
    console.error('Error reading database:', error);
    return [];
  }
}

export async function getCallById(id) {
  const calls = await getCalls();
  return calls.find(call => call.id === id) || null;
}

export async function saveCall(call) {
  await ensureDb();
  try {
    const calls = await getCalls();
    const index = calls.findIndex(c => c.id === call.id);
    
    if (index !== -1) {
      // Update existing call
      calls[index] = { ...calls[index], ...call, updatedAt: new Date().toISOString() };
    } else {
      // Create new call
      calls.push({
        ...call,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
    
    await fs.writeFile(DB_PATH, JSON.stringify(calls, null, 2), 'utf-8');
    return call;
  } catch (error) {
    console.error('Error saving to database:', error);
    throw error;
  }
}

export async function deleteCall(id) {
  await ensureDb();
  try {
    const calls = await getCalls();
    const callToDelete = calls.find(c => c.id === id);
    if (!callToDelete) return false;
    
    // Remove from array
    const filteredCalls = calls.filter(c => c.id !== id);
    await fs.writeFile(DB_PATH, JSON.stringify(filteredCalls, null, 2), 'utf-8');
    
    // Try to delete physical audio file if it is in the public/uploads folder
    if (callToDelete.audioPath) {
      const fullPath = path.join(process.cwd(), 'public', callToDelete.audioPath);
      try {
        await fs.unlink(fullPath);
      } catch (err) {
        console.warn(`Could not delete audio file: ${fullPath}`, err.message);
      }
    }
    return true;
  } catch (error) {
    console.error('Error deleting call:', error);
    throw error;
  }
}

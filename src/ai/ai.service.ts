import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { GenerateContentDto } from './dto/generate-content/generate-content.dto';

@Injectable()
export class AiService {
  async generateContent(dto: GenerateContentDto) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new InternalServerErrorException('GEMINI_API_KEY tidak ditemukan di .env');
    }

    const model = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    // Prompt persis seperti di Laravel
    const prompt =
      dto.type === 'literacy'
        ? `Buatkan teks literasi pendek (maks 100 kata) untuk siswa SMP tentang salah satu teori di mata pelajaran ${dto.subject}. Sesuaikan dengan mata pelajaran dan teknis yang sederhana. Berikan satu pertanyaan refleksi tentang bacaan tersebut. Jangan buat juga ada huruf tebal, semua huruf biasa saja. Khusus untuk Pelajaran Bahasa Inggris, buat saja teks dalam bahasa Inggris.`
        : `Buatkan satu soal numerasi kontekstual tentang ${dto.subject} untuk siswa SMP di Tapanuli Utara. Berikan petunjuk langkah berpikirnya.`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      });

      const result: any = await response.json();

      // 1. Cek error dari Google API
      if (result.error) {
        throw new BadRequestException({
          error: `API Error: ${result.error.message}`,
          details: result.error,
        });
      }

      // 2. Cek apakah candidates ada
      if (!result.candidates || result.candidates.length === 0) {
        throw new InternalServerErrorException({
          error: 'AI tidak dapat menghasilkan konten. Coba ganti mata pelajaran atau periksa API Key.',
          raw: result,
        });
      }

      // 3. Ambil konten teks
      const content = result.candidates[0].content.parts[0].text || 'Konten kosong';

      return { content };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof InternalServerErrorException) {
        throw error;
      }
      throw new InternalServerErrorException((error as Error).message);
    }
  }
}
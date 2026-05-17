import { Result, Error } from '@building-blocks/domain';
import { PersonName } from '../value-objects/person-name.vo';

export class PublicSlugGenerator {
  public async generate(name: PersonName, isSlugTaken: (slug: string) => Promise<boolean>): Promise<Result<string>> {
    const maxRetries = 5;
    
    // Very basic profanity filter for example purposes
    const profanityList = ['badword', 'offensive'];
    
    for (let i = 0; i < maxRetries; i++) {
      const hash = Math.random().toString(36).substring(2, 6);
      const rawSlug = `${name.first}-${name.last}-${hash}`.toLowerCase().replace(/[^a-z0-9-]/g, '');
      
      const isProfane = profanityList.some(word => rawSlug.includes(word));
      if (isProfane) continue;

      const taken = await isSlugTaken(rawSlug);
      if (!taken) return Result.success(rawSlug);
    }
    
    return Result.failure(new Error('E-SLUG-GENERATION', 'Failed to generate a unique slug.'));
  }
}

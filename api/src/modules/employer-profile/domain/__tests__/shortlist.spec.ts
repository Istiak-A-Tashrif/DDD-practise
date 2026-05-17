import { Shortlist } from '../shortlist';
import { EmployerProfileId, ShortlistMemberId } from '../value-objects';

describe('Shortlist Aggregate', () => {
  const profileId = EmployerProfileId.generate();

  it('should create a valid shortlist', () => {
    const result = Shortlist.create(profileId, 'My Candidates');
    expect(result.isSuccess).toBe(true);
    expect(result.value.name).toBe('My Candidates');
  });

  it('should add a candidate', () => {
    const shortlist = Shortlist.create(profileId, 'My Candidates').value;
    const result = shortlist.addCandidate('candidate-1', 85);
    
    expect(result.isSuccess).toBe(true);
    expect(shortlist.members.length).toBe(1);
    expect(shortlist.members[0].candidateUserId).toBe('candidate-1');
  });

  it('should prevent duplicate candidates', () => {
    const shortlist = Shortlist.create(profileId, 'My Candidates').value;
    shortlist.addCandidate('candidate-1');
    const result = shortlist.addCandidate('candidate-1');
    
    expect(result.isFailure).toBe(true);
    expect(result.error?.code).toBe('DUPLICATE_CANDIDATE');
  });

  it('should remove a candidate', () => {
    const shortlist = Shortlist.create(profileId, 'My Candidates').value;
    shortlist.addCandidate('candidate-1');
    const memberId = shortlist.members[0].id;
    
    const result = shortlist.removeCandidate(memberId);
    expect(result.isSuccess).toBe(true);
    expect(shortlist.members.length).toBe(0);
  });

  it('should prevent mutation if deleted', () => {
    const shortlist = Shortlist.create(profileId, 'My Candidates').value;
    shortlist.delete();
    
    expect(shortlist.rename('New Name').isFailure).toBe(true);
    expect(shortlist.addCandidate('candidate-2').isFailure).toBe(true);
  });
});

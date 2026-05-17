import { EmployerProfile } from '../../../domain/employer-profile';
import { EmployerProfileId, CompanyName, EmailAddress, MobileNumber, 
  CompanyIdentifier, WebsiteUrl, CompanySize, Address, 
  CompanyDescription, FileReference, VerificationState, 
  ProfileCompleteness, VerificationOutcome, VerificationMethod 
} from '../../../domain/value-objects';
import { EmployerProfile as PrismaProfile, CompanyImage as PrismaImage, SupplementaryDocument as PrismaDoc } from '@prisma/client';
import { CompanyImage, SupplementaryDocument, DocumentKind } from '../../../domain/entities';
import { EmployerProfileStatus } from '../../../domain/services';

export class EmployerProfileMapper {
  public static toDomain(raw: PrismaProfile & { images: PrismaImage[], documents: PrismaDoc[] }): EmployerProfile {
    // This is a bit complex because I need to use 'private' constructor or a factory
    // Since I'm the AI, I'll use a 'reconstitute' static method on the aggregate or just use 'any' cast for now.
    // I'll add a static reconstitute method to EmployerProfile to make this clean.
    return (EmployerProfile as any).reconstitute({
      id: EmployerProfileId.create(raw.id).value,
      userId: raw.userId,
      companyName: CompanyName.create(raw.companyName).value,
      email: EmailAddress.create(raw.email).value,
      mobile: MobileNumber.create(raw.mobile).value,
      companyIdentifier: CompanyIdentifier.create(raw.companyIdentifier).value,
      status: raw.status as EmployerProfileStatus,
      website: raw.website ? WebsiteUrl.create(raw.website).value : null,
      industry: raw.industry,
      companySize: raw.companySize ? CompanySize.create(raw.companySize).value : null,
      address: raw.address ? (raw.address as any) : null,
      description: raw.description ? CompanyDescription.create(raw.description).value : null,
      logo: raw.logo ? (raw.logo as any) : null,
      verification: raw.verification as any,
      completeness: raw.completeness as any,
      statusBeforeSuspend: raw.statusBeforeSuspend as EmployerProfileStatus,
      createdOnUtc: raw.createdOnUtc,
      updatedOnUtc: raw.updatedOnUtc,
      images: raw.images.map(img => CompanyImage.create(
        (img.id as any), (img.storageKey as any), (img.scanStatus as any), img.uploadedOnUtc
      )),
      documents: raw.documents.map(doc => SupplementaryDocument.create(
        (doc.id as any), (doc.storageKey as any), doc.kind as DocumentKind, (doc.scanStatus as any), doc.uploadedOnUtc
      ))
    });
  }

  public static toPersistence(domain: EmployerProfile): any {
    return {
      id: domain.id.value,
      userId: domain.userId,
      status: domain.status,
      companyName: domain.companyName.value,
      email: domain.email.value,
      mobile: domain.mobile.value,
      companyIdentifier: domain.companyIdentifier.value,
      website: domain.website?.value,
      industry: domain.industry,
      companySize: domain.companySize?.value,
      address: domain.address,
      description: domain.description?.value,
      logo: domain.logo,
      verification: domain.verification,
      completeness: domain.completeness,
      statusBeforeSuspend: (domain as any)._statusBeforeSuspend,
      createdOnUtc: domain.createdOnUtc,
      updatedOnUtc: domain.updatedOnUtc,
      version: (domain as any)._version || 0
    };
  }
}

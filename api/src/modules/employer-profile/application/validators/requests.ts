import { IsEmail, IsNotEmpty, IsString, MaxLength, Matches, IsOptional } from 'class-validator';

export class RegisterEmployerRequest {
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  companyName: string;

  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^\+?[1-9]\d{1,14}$/)
  mobile: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^[a-zA-Z0-9]+$/)
  companyIdentifier: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  password: string;
}

export class CompleteLevel2Request {
  @IsNotEmpty()
  @IsString()
  website: string;

  @IsNotEmpty()
  @IsString()
  industry: string;

  @IsNotEmpty()
  @IsString()
  companySize: string;

  @IsNotEmpty()
  address: {
    line1: string;
    line2?: string | null;
    city: string;
    district: string;
    postcode?: string | null;
    country: string;
  };

  @IsNotEmpty()
  @IsString()
  @MaxLength(5000)
  description: string;
}

import { CreateInvitationDto, ListInvitationsQueryDto } from './dto/req.dto';
import { AcceptInvitationDto } from '../auth/dto/req.dto';

export type CreateInvitationArg = CreateInvitationDto;

export type ListInvitationsArg = ListInvitationsQueryDto;

export type AcceptInvitationArg = AcceptInvitationDto;

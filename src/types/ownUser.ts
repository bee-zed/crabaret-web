import type { UserDto } from '@jellyfin/sdk/lib/generated-client/models/user-dto';

/** A user of a Crabaret server. `Name` is only shown; signing in takes the username. A Jellyfin server has one name for both. */
export interface OwnUser extends UserDto {
    Username?: string
    Email?: string
}

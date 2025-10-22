import * as sdk from 'matrix-js-sdk';
import {RoomEvent} from 'matrix-js-sdk';
import wol from "wake_on_lan";

export const client = sdk.createClient({
    baseUrl: process.env.MATRIX_BASE_URL,
    userId: process.env.MATRIX_USER_ID,
    accessToken: process.env.MATRIX_ACCESS_TOKEN
});

await client.startClient({initialSyncLimit: 0});


client.on(RoomEvent.Timeline, async function (event, room, toStartOfTimeline) {
    if (event.getType() !== 'm.room.message' || event.event.sender === client.getUserId()) return;
    if (event.getRoomId() !== process.env.MATRIX_ROOM_ID) return;
    if (Date.now() - event.getTs() > 10_000) return; // Ignore messages older than 10 seconds, likely replays from earlier

    wol.wake(process.env.TARGET_MAC, (err) => {
        if (err) {
            console.error('WOL error', err);
        }
        client.sendEvent(event.getRoomId(), 'm.reaction', {
            'm.relates_to': {
                'rel_type': 'm.annotation',
                'event_id': event.event.event_id,
                'key': !err ? '✅' : '❌'
            }
        });
    });
});

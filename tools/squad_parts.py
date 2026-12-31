"""Pack the magazine last in each carbine index so it can leave in one piece."""
import numpy as np


def pack_carbine(position, uv, normal, near, far):
    position = np.asarray(position, '<i2')
    uv = np.asarray(uv, '<u2')
    normal = np.asarray(normal, 'i1')
    near, far = np.asarray(near, int), np.asarray(far, int)
    _, y, z = position.T / 32767
    u = uv[:, 0] / 65535 * 1600
    # The magazine's two side inserts are separate shells. They use the
    # same atlas tile as the body, which they share with the pistol grip.
    pocket = (z < -.370) & (z > -.475)
    magazine = pocket & (y < -.016) & (u > 512) & (u < 1024)
    # The source model has flat remnants of a cartridge stack inside the
    # opaque walls. These are never visible, including on the loose part.
    hidden = pocket & (y < -.098) & (u > 1536)
    assert not np.any(magazine & hidden)
    near = near[~hidden[near].any(axis=1)]
    far = far[~hidden[far].any(axis=1)]

    # Restore the section of barrel that simplifies down to a line.
    def barrel(faces):
        ends = z[faces]
        return (ends.min(1) < -.716) & (ends.max(1) > -.716)

    far = np.concatenate((far[~barrel(far)], near[barrel(near)]))

    def partition(faces):
        split = magazine[faces]
        assert np.all(split.all(1) == split.any(1)), 'triangle crosses magazine boundary'
        moving = split[:, 0]
        assert np.any(moving) and np.any(~moving)
        return np.concatenate((faces[~moving], faces[moving])), 3 * int(moving.sum())

    near, take = partition(near)
    far, far_take = partition(far)
    used = np.unique(np.concatenate((near, far)))
    assert max(len(used), near.size, far.size) < 65536
    remap = np.empty(len(position), '<u2')
    remap[used] = np.arange(len(used))
    header = np.array([len(used),near.size,take,far_take], '<u2')
    payload = b''.join(a.tobytes() for a in
                       (header, remap[near], position[used], uv[used], normal[used]))
    lod = np.concatenate(([len(used),near.size,far.size],remap[far].ravel())).astype('<u2')
    return payload, lod

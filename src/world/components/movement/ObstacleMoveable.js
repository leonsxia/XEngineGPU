import { Vector3 } from 'three';
import EventEmitter from '../../systems/EventEmitter';

const _v1 = new Vector3();

class ObstacleMoveable extends EventEmitter {
    
    #fallingTime = 0;
    #g = 9.8;

    constructor() {

        super();

    }

    resetFallingState() {

        this.#fallingTime = 0;

    }

    fallingTick(params) {

        const { delta, obstacle } = params;

        const now = this.#fallingTime + delta;
        const deltaY = .5 * this.#g * (now ** 2 - this.#fallingTime ** 2);
        obstacle.group.position.y -= deltaY;

        this.#fallingTime = now;

    }

    setOnLandPoint(params) {

        const { points, obstacle } = params;

        // descending order;
        points.sort((a, b) => {
            return b.y - a.y;
        });

        const dir = _v1.copy(points[0]);
        dir.y += obstacle.height * .5;
        obstacle.group.position.y = obstacle.group.parent ? obstacle.group.parent.worldToLocal(dir).y : dir.y;

    }

}

export { ObstacleMoveable };
import { Circle } from '../../Models';

class CollisionOctagon extends Circle {

    constructor(specs) {

        specs.segments = 8;
        super(specs);

    }

}

export { CollisionOctagon };
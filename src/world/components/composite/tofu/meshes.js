import { Mesh } from 'three';
import { createGeometries } from './geometires';
import { createMaterials } from './materials';
import { createDefaultBoundingBox, createTofuPushingOBBBox, createSovBoundingSphere } from '../../physics/collisionHelper';

function createMeshes(size) {

    const { width = .9, depth = .9 } = size;
    const geometires = createGeometries(size);
    const materials = createMaterials();

    const body = new Mesh(geometires.body, materials.body);
    body.name = 'body';
    body.position.set(0, 0, - depth / 6);
    body.visible = true;

    const slotLeft = new Mesh(geometires.slot, materials.slot);
    slotLeft.name = 'slotLeft';
    slotLeft.position.set( width / 3, 0, depth / 3);
    slotLeft.visible = true;

    const slotRight = slotLeft.clone();
    slotRight.name = 'slotRight'
    slotRight.position.set(- width / 3, 0, depth / 3);
    slotRight.visible = true;

    return { 
        body, slotLeft, slotRight
    };

}

function createDefaultBoundingObjectMeshes(size) {

    const { width = .9, depth = .9, height = 1.8 } = size;

    const bbSpecs = {

        width, depth, height,
        showBB: false, showBS: false, showBBW: false

    };

    const bbObjects = createDefaultBoundingBox(bbSpecs);

    const pushingObbSpecs = { height, depth, show: false };
    const pushingOBBBox = createTofuPushingOBBBox(pushingObbSpecs);

    return {
        bbObjects,
        pushingOBBBox
    };

}

function createSovBoundingSphereMesh(size) {

    const { width = .9, depth = .9, height = 1.8, sovRadius = Math.max(width, depth, height) } = size;

    const sovSphereSpecs = {
        sovRadius, showBS: false
    }

    const sovSphere = createSovBoundingSphere(sovSphereSpecs);

    return { sovSphere };

}

export { createMeshes, createDefaultBoundingObjectMeshes, createSovBoundingSphereMesh };
// cable-model.js — Cable, conductor, shield, twist, harness data models

const CableModel = (() => {
    // === Cable ===
    function createCable(opts = {}) {
        return {
            id: 'cable-' + Math.random().toString(36).substr(2, 9),
            name: opts.name || 'Cable',
            partNumber: opts.partNumber || '',
            type: opts.type || 'multi-conductor', // multi-conductor, coax, twisted-pair, ribbon
            conductorCount: opts.conductorCount || 2,
            gauge: opts.gauge || '22 AWG',
            outerDiameter: opts.outerDiameter || '',
            color: opts.color || '',
            manufacturer: opts.manufacturer || '',
            description: opts.description || '',
            conductors: opts.conductors || [],
            shields: opts.shields || [],
            twists: opts.twists || []
        };
    }

    // === Conductor ===
    function createConductor(opts = {}) {
        return {
            id: 'cond-' + Math.random().toString(36).substr(2, 9),
            wireNumber: opts.wireNumber || '',
            gauge: opts.gauge || '22 AWG',
            color: opts.color || '',
            signalName: opts.signalName || '',
            fromComponent: opts.fromComponent || '',
            fromPin: opts.fromPin || '',
            toComponent: opts.toComponent || '',
            toPin: opts.toPin || '',
            cableId: opts.cableId || '',
            length: opts.length || '',
            notes: opts.notes || ''
        };
    }

    // === Shield ===
    function createShield(opts = {}) {
        return {
            id: 'shield-' + Math.random().toString(36).substr(2, 9),
            coverage: opts.coverage || '95%',
            drainWire: opts.drainWire || false,
            groundPoint: opts.groundPoint || '',
            conductorIds: opts.conductorIds || [],
            cableId: opts.cableId || ''
        };
    }

    // === Twist ===
    function createTwist(opts = {}) {
        return {
            id: 'twist-' + Math.random().toString(36).substr(2, 9),
            twistRate: opts.twistRate || '',
            conductorIds: opts.conductorIds || [],
            cableId: opts.cableId || ''
        };
    }

    // === Harness ===
    function createHarness(opts = {}) {
        return {
            id: 'harness-' + Math.random().toString(36).substr(2, 9),
            name: opts.name || 'Harness',
            partNumber: opts.partNumber || '',
            revision: opts.revision || 'A',
            description: opts.description || '',
            cables: opts.cables || [],
            segments: opts.segments || [],
            breakoutPoints: opts.breakoutPoints || [],
            totalLength: opts.totalLength || ''
        };
    }

    function createSegment(opts = {}) {
        return {
            id: 'seg-' + Math.random().toString(36).substr(2, 9),
            name: opts.name || '',
            fromBreakout: opts.fromBreakout || '',
            toBreakout: opts.toBreakout || '',
            cableIds: opts.cableIds || [],
            length: opts.length || '',
            bundleDiameter: opts.bundleDiameter || ''
        };
    }

    // === Connector ===
    function createConnector(opts = {}) {
        return {
            id: 'conn-' + Math.random().toString(36).substr(2, 9),
            name: opts.name || 'Connector',
            partNumber: opts.partNumber || '',
            type: opts.type || '',
            pinCount: opts.pinCount || 0,
            gender: opts.gender || 'male', // male, female
            series: opts.series || '',
            manufacturer: opts.manufacturer || '',
            layout: opts.layout || 'rectangular', // rectangular, circular, custom
            matesWith: opts.matesWith || '', // connector ID it mates with
            contacts: opts.contacts || []
        };
    }

    function createContact(opts = {}) {
        return {
            id: 'contact-' + Math.random().toString(36).substr(2, 9),
            pinNumber: opts.pinNumber || '',
            signalName: opts.signalName || '',
            wireNumber: opts.wireNumber || '',
            gauge: opts.gauge || '',
            conductorId: opts.conductorId || '',
            description: opts.description || ''
        };
    }

    return {
        createCable, createConductor, createShield, createTwist,
        createHarness, createSegment, createConnector, createContact
    };
})();

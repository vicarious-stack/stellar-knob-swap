//! Version 2 of the fixture interface, with two deliberate changes:
//! `set_band` swaps two `u32` argument names, and `tip` replaces both names.
#![no_std]

use soroban_sdk::{contract, contractimpl, contracttype, Env};

/// What the contract understood the caller to mean.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Band {
    pub ceiling: u32,
    pub floor: u32,
}

#[contract]
pub struct Knobs;

#[contractimpl]
impl Knobs {
    pub fn set_band(_env: Env, ceiling: u32, floor: u32) -> Band {
        Band { ceiling, floor }
    }

    pub fn tip(_env: Env, amount: u32, extra: u32) -> u32 {
        amount.saturating_add(extra)
    }

    pub fn width(_env: Env, floor: u32, ceiling: u32) -> u32 {
        ceiling.saturating_sub(floor)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stale_positional_call_succeeds_with_the_values_exchanged() {
        let env = Env::default();
        let client = KnobsClient::new(&env, &env.register(Knobs, ()));
        assert_eq!(client.set_band(&2, &9), Band { floor: 9, ceiling: 2 });
        assert_eq!(client.set_band(&9, &2), Band { floor: 2, ceiling: 9 });
    }
}

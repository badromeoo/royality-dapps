import { ethers } from "hardhat";
import { expect } from "chai";
import { SongRegistry, SongRegistry__factory } from "../typechain-types";

describe("SongRegistry Contract", function () {
  let songRegistry: SongRegistry;
  let owner: Awaited<ReturnType<(typeof ethers)["getSigners"]>>[0];
  let addr1: Awaited<ReturnType<(typeof ethers)["getSigners"]>>[1];
  let addr2: Awaited<ReturnType<(typeof ethers)["getSigners"]>>[2];

  beforeEach(async () => {
    const signers = await ethers.getSigners();
    owner = signers[0];
    addr1 = signers[1];
    addr2 = signers[2];

    const SongRegistryFactory = (await ethers.getContractFactory("SongRegistry")) as unknown as SongRegistry__factory;
    songRegistry = await SongRegistryFactory.deploy();
    if ((songRegistry as any).waitForDeployment) {
      await (songRegistry as any).waitForDeployment();
    }
  });

  it("should register a song with correct royalties (robust)", async () => {
    const addr1Address = await addr1.getAddress();
    const addr2Address = await addr2.getAddress();

    type RoyaltyInput = { payee: string; share: number };

    const royalties: RoyaltyInput[] = [
      { payee: addr1Address, share: 50 },
      { payee: addr2Address, share: 50 },
    ];

    // register song
    await songRegistry.registerSong("Lagu Cinta", royalties as unknown as any);

    // ambil id terbaru dari songCount (kontrak menambahkan mulai dari 1)
    const latestIdRaw = await songRegistry.songCount();
    const latestId = Number(latestIdRaw); // biasanya BigInt-like, convert ke number

    // baca songs(latestId)
    const songInfo = await songRegistry.songs(latestId);
    // tergantung bagaimana solidity mengembalikan struct, bisa named atau tuple
    const title = (songInfo as any).title ?? (songInfo as any)[1];
    expect(title).to.equal("Lagu Cinta");

    // ambil royalty receivers via getter yang ada di kontrak
    const royaltiesReturned = await songRegistry.getRoyaltyReceivers(latestId);
    // royaltiesReturned biasanya array of struct/tuples
    const first = royaltiesReturned[0] as any;
    const payee0 = first.payee ?? first[0];
    const share0 = first.share ?? first[1];
    expect(payee0).to.equal(addr1Address);
    expect(Number(share0)).to.equal(50);

    const second = royaltiesReturned[1] as any;
    const payee1 = second.payee ?? second[0];
    const share1 = second.share ?? second[1];
    expect(payee1).to.equal(addr2Address);
    expect(Number(share1)).to.equal(50);
  });

  it("should allow withdrawing royalties correctly", async () => {
    const ownerAddress = await owner.getAddress();
    const royalties = [{ payee: ownerAddress, share: 100 }];

    // register song
    await songRegistry.registerSong("Lagu Bahagia", royalties as any);

    // ambil id yang baru dibuat
    const latestIdRaw = await songRegistry.songCount();
    const latestId = Number(latestIdRaw);

    // kirim 1 ETH ke payRoyalty dengan id yang benar
    const oneEth = ethers.parseEther("1.0");
    await songRegistry.payRoyalty(latestId, { value: oneEth });

    // cek pendingWithdrawals untuk owner
    const pending = await songRegistry.pendingWithdrawals(ownerAddress);
    expect(pending).to.equal(oneEth); // karena share 100% => full amount

    // cek withdraw: ambil balance sebelum, panggil withdraw, cek balance bertambah
    const balanceBefore = await ethers.provider.getBalance(ownerAddress);
    // panggil withdraw dari signer owner
    await songRegistry.connect(owner).withdraw();

    const balanceAfter = await ethers.provider.getBalance(ownerAddress);
    // balanceAfter seharusnya naik (minus gas), jadi pastikan pending menjadi 0
    const pendingAfter = await songRegistry.pendingWithdrawals(ownerAddress);
    expect(pendingAfter).to.equal(0);

    // minimal assert bahwa balanceAfter > balanceBefore (karena gas variabel, ini cukup umum)
    expect(balanceAfter).to.be.gt(balanceBefore);
  });
});
